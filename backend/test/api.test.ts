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

test('analytics tracking classifies sources, resolves city/country, and enforces auth on summary', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const unauth = await reqJson(baseUrl, '/api/analytics/summary?range=24h');
    assert.equal(unauth.status, 401);

    const browserUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
    const t1 = await reqJson(baseUrl, '/api/analytics/track', {
      method: 'POST',
      headers: {
        'user-agent': browserUa,
        'x-vercel-ip-country': 'IN',
        'x-vercel-ip-city': 'Bhavnagar',
        'x-forwarded-for': '203.0.113.42',
      },
      body: JSON.stringify({ path: '/', referrer: 'https://www.google.com/search?q=scalifts' }),
    });
    assert.equal(t1.status, 202);

    const t2 = await reqJson(baseUrl, '/api/analytics/track', {
      method: 'POST',
      headers: {
        'user-agent': browserUa,
        'x-vercel-ip-country': 'US',
        'x-vercel-ip-city': 'New%20York',
      },
      body: JSON.stringify({ path: '/services', referrer: 'https://www.linkedin.com/feed/' }),
    });
    assert.equal(t2.status, 202);

    const t3 = await reqJson(baseUrl, '/api/analytics/track', {
      method: 'POST',
      headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' },
      body: JSON.stringify({ path: '/contact', utmSource: 'instagram' }),
    });
    assert.equal(t3.status, 202);

    // Bot / uptime monitor should be ignored
    const tBot = await reqJson(baseUrl, '/api/analytics/track', {
      method: 'POST',
      headers: { 'user-agent': 'UptimeRobot/2.0' },
      body: JSON.stringify({ path: '/' }),
    });
    assert.equal(tBot.status, 202);

    // Internal portal path should not be recorded
    const tSkip = await reqJson(baseUrl, '/api/analytics/track', {
      method: 'POST',
      body: JSON.stringify({ path: '/ops-portal-9k2x' }),
    });
    assert.equal(tSkip.status, 202);

    const loginRes = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@scalifts.com', password: 'StrongPass!123' }),
    });
    assert.equal(loginRes.status, 200);
    const token = loginRes.body.token as string;

    const sum24 = await reqJson(baseUrl, '/api/analytics/summary?range=24h', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(sum24.status, 200);
    assert.equal(sum24.body.totalViews, 3);
    assert.deepEqual(
      sum24.body.bySource.map((s: { source: string }) => s.source).sort(),
      ['Google', 'Instagram', 'LinkedIn']
    );
    assert.ok(
      sum24.body.byLocation.some((l: { country: string; city: string }) => l.country === 'India' && l.city === 'Bhavnagar')
    );
    assert.ok(
      sum24.body.byLocation.some((l: { country: string; city: string }) => l.country === 'United States' && l.city === 'New York')
    );
    assert.ok(
      sum24.body.recentVisits.some((v: { path: string; ipAddress: string; device: string }) => v.path === '/' && v.ipAddress === '203.0.113.42' && v.device === 'Desktop · Chrome')
    );

    const today = new Date().toISOString().slice(0, 10);
    const sumCustom = await reqJson(baseUrl, `/api/analytics/summary?range=custom&from=${today}&to=${today}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(sumCustom.status, 200);
    assert.equal(sumCustom.body.totalViews, 3);
  } finally {
    server.close();
  }
});
