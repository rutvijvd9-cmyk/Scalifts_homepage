import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { MemoryStore } from '../src/db/store.js';
import { hashPassword } from '../src/security/crypto.js';

async function startTestServer() {
  const store = new MemoryStore();
  store.users.set('admin-1', {
    id: 'admin-1',
    email: 'admin@scalifts.com',
    fullName: 'Admin User',
    passwordHash: hashPassword('StrongPass!123'),
    roleName: 'admin',
    permissions: ['*'],
    isActive: true,
  });
  store.users.set('sales-1', {
    id: 'sales-1',
    email: 'sales@scalifts.com',
    fullName: 'Sales Rep',
    passwordHash: hashPassword('SalesPass!123'),
    roleName: 'sales',
    permissions: ['leads:read', 'leads:write'],
    isActive: true,
  });
  store.users.set('support-1', {
    id: 'support-1',
    email: 'support@scalifts.com',
    fullName: 'Support Agent',
    passwordHash: hashPassword('SupportPass!123'),
    roleName: 'support',
    permissions: ['leads:read'],
    isActive: true,
  });

  const app = createApp(store, { disableRateLimit: true });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return { store, server, baseUrl };
}

async function reqJson(baseUrl: string, path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

test('health, enquiries, duplicate detection, and honeypot', async () => {
  const { server, baseUrl, store } = await startTestServer();
  try {
    const health = await reqJson(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');

    // Honeypot filled -> 400
    const bot = await reqJson(baseUrl, '/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        formType: 'quick',
        sourcePage: 'Scalifts-Immersive-V5.html',
        name: 'Bot',
        email: 'bot@example.com',
        requirements: 'Spam message here',
        _gotcha: 'http://spam.example',
      }),
    });
    assert.equal(bot.status, 400);

    // Valid consultation enquiry with empty goals (uses selected needs)
    const first = await reqJson(baseUrl, '/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        formType: 'consultation',
        sourcePage: 'Scalifts-Contact-Consultation.html',
        name: 'Asha Patel',
        email: 'asha@brand.example',
        company: 'Brand Co',
        needs: ['Commerce & Marketplaces', 'Growth & Discovery'],
        requirements: '',
      }),
    });
    assert.equal(first.status, 201);
    assert.match(first.body.referenceNumber, /^SCAL-\d{4}-[0-9A-F]{6}$/);
    assert.equal(first.body.duplicateDetected, false);

    // Second submission same email within 24h -> duplicateDetected: true
    const second = await reqJson(baseUrl, '/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        formType: 'quick',
        sourcePage: 'Scalifts-Business-Solutions.html',
        name: 'Asha Patel',
        email: 'asha@brand.example',
        requirements: 'Follow-up note on timeline.',
      }),
    });
    assert.equal(second.status, 201);
    assert.equal(second.body.duplicateDetected, true);
    assert.equal(store.leads.size, 2);
  } finally {
    server.close();
  }
});

test('auth, session revocation, and RBAC on CRM leads', async () => {
  const { server, baseUrl, store } = await startTestServer();
  try {
    // Seed one lead
    const enq = await reqJson(baseUrl, '/api/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        formType: 'quick',
        sourcePage: 'Scalifts-Immersive-V5.html',
        name: 'Rohan Mehta',
        email: 'rohan@acme.example',
        requirements: 'Need custom CRM integration.',
      }),
    });
    const leadId = enq.body.leadId as string;

    // Unauthenticated -> 401
    const unauth = await reqJson(baseUrl, '/api/leads');
    assert.equal(unauth.status, 401);

    // Support user: can read, cannot write
    const supLogin = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'support@scalifts.com', password: 'SupportPass!123' }),
    });
    assert.equal(supLogin.status, 200);
    const supToken = supLogin.body.token as string;

    const supRead = await reqJson(baseUrl, '/api/leads', {
      headers: { authorization: `Bearer ${supToken}` },
    });
    assert.equal(supRead.status, 200);
    assert.equal(supRead.body.leads.length, 1);

    const supWrite = await reqJson(baseUrl, `/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${supToken}` },
      body: JSON.stringify({ status: 'qualified' }),
    });
    assert.equal(supWrite.status, 403);

    // Sales user: can update status, cannot assign
    const salesLogin = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'sales@scalifts.com', password: 'SalesPass!123' }),
    });
    const salesToken = salesLogin.body.token as string;

    const salesAssign = await reqJson(baseUrl, `/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({ assignedTo: '11111111-1111-4111-8111-111111111111' }),
    });
    assert.equal(salesAssign.status, 403);

    const salesPatch = await reqJson(baseUrl, `/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${salesToken}` },
      body: JSON.stringify({ status: 'contacted', notes: 'Called client.' }),
    });
    assert.equal(salesPatch.status, 200);
    assert.equal(salesPatch.body.lead.status, 'contacted');

    // Sales cannot delete -> 403; Admin can delete -> 204
    const salesDel = await reqJson(baseUrl, `/api/leads/${leadId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${salesToken}` },
    });
    assert.equal(salesDel.status, 403);

    const adminLogin = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@scalifts.com', password: 'StrongPass!123' }),
    });
    const adminToken = adminLogin.body.token as string;
    const adminDel = await reqJson(baseUrl, `/api/leads/${leadId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminDel.status, 204);
    assert.equal(store.leads.size, 0);

    // Immediate access revocation
    store.users.get('sales-1')!.isActive = false;
    const revokedUser = await reqJson(baseUrl, '/api/auth/me', {
      headers: { authorization: `Bearer ${salesToken}` },
    });
    assert.equal(revokedUser.status, 403);

    // Logout revokes token
    const logout = await reqJson(baseUrl, '/api/auth/logout', {
      method: 'POST',
      headers: { authorization: `Bearer ${supToken}` },
    });
    assert.equal(logout.status, 204);
    const afterLogout = await reqJson(baseUrl, '/api/auth/me', {
      headers: { authorization: `Bearer ${supToken}` },
    });
    assert.equal(afterLogout.status, 401);
  } finally {
    server.close();
  }
});

test('username/ID login and brute-force lockout after 5 failed attempts', async () => {
  const { server, baseUrl, store } = await startTestServer();
  try {
    store.users.set('admin-id', {
      id: 'admin-id',
      email: 'Scalifts_admin_001!',
      fullName: 'Scalifts Admin',
      passwordHash: hashPassword('TestAdminPass!999'),
      roleName: 'admin',
      permissions: ['*'],
      isActive: true,
    });

    const ok = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'Scalifts_admin_001!', password: 'TestAdminPass!999' }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, 'Scalifts_admin_001!');

    for (let i = 0; i < 5; i++) {
      const bad = await reqJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: 'Scalifts_admin_001!', password: 'wrong-password' }),
      });
      assert.equal(bad.status, 401);
    }

    const locked = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'Scalifts_admin_001!', password: 'TestAdminPass!999' }),
    });
    assert.equal(locked.status, 429);
  } finally {
    server.close();
  }
});
