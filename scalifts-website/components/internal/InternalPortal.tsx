'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  deleteLead,
  getMe,
  listLeads,
  login,
  logout,
  updateLead,
  type AuthUser,
  type LeadItem,
  type LeadPriority,
  type LeadStatus,
} from '@/lib/api';

const TOKEN_KEY = 'scalifts_internal_token';
const STATUSES: LeadStatus[] = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
const PRIORITIES: LeadPriority[] = ['low', 'medium', 'high', 'urgent'];

export function InternalPortal() {
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [query, setQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');

  const loadLeads = useCallback(
    async (activeToken: string) => {
      try {
        const items = await listLeads(activeToken, {
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          q: query.trim() || undefined,
        });
        setLeads(items);
        const drafts: Record<string, string> = {};
        for (const l of items) drafts[l.id] = l.notes || '';
        setNoteDrafts(drafts);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Unable to fetch leads.');
      }
    },
    [statusFilter, priorityFilter, query]
  );

  useEffect(() => {
    const saved = window.sessionStorage.getItem(TOKEN_KEY) || '';
    if (!saved) {
      setLoading(false);
      return;
    }
    getMe(saved)
      .then((u) => {
        setToken(saved);
        setUser(u);
      })
      .catch(() => {
        window.sessionStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (token && user) {
      void loadLeads(token);
    }
  }, [token, user, loadLeads]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await login(email, password);
      window.sessionStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setUser(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    }
  }

  async function handleLogout() {
    if (token) {
      await logout(token).catch(() => {});
    }
    window.sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setLeads([]);
  }

  async function handlePatch(id: string, patch: { status?: LeadStatus; priority?: LeadPriority; notes?: string }) {
    if (!token) return;
    setFeedback('Saving...');
    try {
      const updated = await updateLead(token, id, patch);
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
      setFeedback('Saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleDelete(lead: LeadItem) {
    if (!token) return;
    const label = lead.enquiry?.referenceNumber || lead.enquiry?.name || 'this enquiry';
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    setFeedback('Deleting...');
    try {
      await deleteLead(token, lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setFeedback('Deleted.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  if (loading) {
    return (
      <main id="main-content" style={{ maxWidth: '520px', margin: '80px auto', padding: '0 24px' }}>
        <p>Checking session...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main id="main-content" style={{ maxWidth: '460px', margin: '72px auto', padding: '0 24px' }}>
        <div style={{ border: '1px solid var(--scalifts-border)', backgroundColor: 'var(--scalifts-sandstone)', padding: '32px' }}>
          <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
            Internal Access
          </p>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '34px', fontWeight: 500, margin: '0 0 20px' }}>
            Scalifts Operations
          </h1>
          <form onSubmit={handleLogin} style={{ display: 'grid', gap: '14px' }}>
            <label style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
              <span>Username / ID</span>
              <input
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
              />
            </label>
            <label style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
              <span>Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
              />
            </label>
            <button
              type="submit"
              style={{
                padding: '12px 18px',
                backgroundColor: 'var(--scalifts-navy)',
                color: 'var(--scalifts-ivory)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              Sign In
            </button>
            {authError ? (
              <p role="alert" style={{ margin: 0, fontSize: '14px', color: '#8b2626' }}>
                {authError}
              </p>
            ) : null}
          </form>
        </div>
      </main>
    );
  }

  const canWrite = user.permissions.includes('*') || user.permissions.includes('leads:write');
  const canDelete = user.permissions.includes('*') || user.permissions.includes('leads:delete');

  return (
    <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '40px 24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', paddingBottom: '20px', borderBottom: '1px solid var(--scalifts-border)' }}>
        <div>
          <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 4px' }}>
            Internal CRM • {user.role}
          </p>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '36px', fontWeight: 500, margin: 0 }}>
            Enquiries & Leads ({leads.length})
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '14px', color: 'var(--scalifts-muted)' }}>{user.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            style={{ padding: '8px 14px', border: '1px solid var(--scalifts-border)', background: 'transparent', cursor: 'pointer' }}
          >
            Sign Out
          </button>
        </div>
      </header>

      <section style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', margin: '24px 0' }}>
        <input
          type="search"
          placeholder="Search name, email, company, ref..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: '1 1 240px', padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        />
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          style={{ padding: '10px 12px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void loadLeads(token)}
          style={{ padding: '10px 16px', backgroundColor: 'var(--scalifts-navy)', color: 'var(--scalifts-ivory)', border: 'none', cursor: 'pointer' }}
        >
          Refresh
        </button>
      </section>

      {feedback ? (
        <p role="status" style={{ fontSize: '13px', color: 'var(--scalifts-bronze)', margin: '0 0 16px' }}>
          {feedback}
        </p>
      ) : null}

      {leads.length === 0 ? (
        <p style={{ color: 'var(--scalifts-muted)', padding: '32px 0' }}>No enquiries match the current filters.</p>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {leads.map((lead) => (
            <article
              key={lead.id}
              style={{ border: '1px solid var(--scalifts-border)', backgroundColor: 'var(--scalifts-sandstone)', padding: '20px', display: 'grid', gap: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <strong style={{ fontSize: '18px', fontFamily: 'var(--font-serif)' }}>
                    {lead.enquiry?.name || 'Unknown'}
                  </strong>{' '}
                  <span style={{ fontSize: '13px', color: 'var(--scalifts-bronze)', marginLeft: '8px' }}>
                    {lead.enquiry?.referenceNumber}
                  </span>
                  {lead.duplicateOfLeadId ? (
                    <span style={{ fontSize: '12px', color: '#8b2626', marginLeft: '10px' }}>
                      Possible duplicate (24h)
                    </span>
                  ) : null}
                  <div style={{ fontSize: '14px', color: 'var(--scalifts-muted)', marginTop: '4px' }}>
                    {lead.enquiry?.email}
                    {lead.enquiry?.phone ? ` • ${lead.enquiry.phone}` : ''}
                    {lead.enquiry?.company ? ` • ${lead.enquiry.company}` : ''}
                    {lead.enquiry?.sourcePage ? ` • via ${lead.enquiry.sourcePage}` : ''}
                  </div>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--scalifts-muted)' }}>
                  {new Date(lead.createdAt).toLocaleString()}
                </div>
              </div>

              {(lead.enquiry?.interest || (lead.enquiry?.needs?.length ?? 0) > 0) ? (
                <div style={{ fontSize: '13px', color: 'var(--scalifts-charcoal)' }}>
                  <strong>Interest:</strong> {lead.enquiry?.interest || lead.enquiry?.needs?.join(', ')}
                </div>
              ) : null}

              {lead.enquiry?.requirements ? (
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, background: 'var(--scalifts-ivory)', padding: '12px', border: '1px solid var(--scalifts-border)' }}>
                  {lead.enquiry.requirements}
                </p>
              ) : null}

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  aria-label="Lead status"
                  disabled={!canWrite}
                  value={lead.status}
                  onChange={(e) => void handlePatch(lead.id, { status: e.target.value as LeadStatus })}
                  style={{ padding: '6px 10px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  aria-label="Lead priority"
                  disabled={!canWrite}
                  value={lead.priority}
                  onChange={(e) => void handlePatch(lead.id, { priority: e.target.value as LeadPriority })}
                  style={{ padding: '6px 10px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input
                  type="text"
                  disabled={!canWrite}
                  placeholder="Internal notes..."
                  value={noteDrafts[lead.id] ?? ''}
                  onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))}
                  style={{ flex: '1 1 260px', padding: '7px 10px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)' }}
                />
                {canWrite ? (
                  <button
                    type="button"
                    onClick={() => void handlePatch(lead.id, { notes: noteDrafts[lead.id] ?? '' })}
                    style={{ padding: '7px 14px', backgroundColor: 'var(--scalifts-navy)', color: 'var(--scalifts-ivory)', border: 'none', cursor: 'pointer', fontSize: '13px' }}
                  >
                    Save Note
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => void handleDelete(lead)}
                    style={{ padding: '7px 14px', backgroundColor: 'transparent', color: '#8b2626', border: '1px solid #8b2626', cursor: 'pointer', fontSize: '13px' }}
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
