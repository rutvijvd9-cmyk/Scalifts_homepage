'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  deleteLead,
  getAnalyticsSummary,
  getMe,
  listLeads,
  login,
  logout,
  updateLead,
  type AnalyticsRange,
  type AnalyticsSummary,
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

  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('24h');
  const [customFrom, setCustomFrom] = useState(() => new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10));
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsError, setAnalyticsError] = useState('');
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const loadAnalytics = useCallback(
    async (activeToken: string, range: AnalyticsRange, from?: string, to?: string) => {
      setAnalyticsLoading(true);
      setAnalyticsError('');
      try {
        const data = await getAnalyticsSummary(activeToken, { range, from, to });
        setAnalytics(data);
      } catch (err) {
        setAnalyticsError(err instanceof Error ? err.message : 'Unable to load analytics.');
      } finally {
        setAnalyticsLoading(false);
      }
    },
    []
  );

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
      void loadAnalytics(token, analyticsRange, customFrom, customTo);
    }
  }, [token, user, loadLeads, loadAnalytics, analyticsRange, customFrom, customTo]);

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

      <section style={{ margin: '24px 0 32px', border: '1px solid var(--scalifts-border)', backgroundColor: 'var(--scalifts-sandstone)', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '11px', color: 'var(--scalifts-bronze)', margin: '0 0 4px' }}>
              Website Traffic
            </p>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, margin: 0 }}>
              {analyticsLoading ? 'Loading...' : `${analytics?.totalViews ?? 0} Views`}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {([
              ['24h', '24 Hours'],
              ['7d', '1 Week'],
              ['30d', '1 Month'],
              ['custom', 'Custom Dates'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setAnalyticsRange(value)}
                style={{
                  padding: '7px 12px',
                  border: '1px solid var(--scalifts-border)',
                  backgroundColor: analyticsRange === value ? 'var(--scalifts-navy)' : 'var(--scalifts-ivory)',
                  color: analyticsRange === value ? 'var(--scalifts-ivory)' : 'var(--scalifts-charcoal)',
                  cursor: 'pointer',
                  fontSize: '13px',
                }}
              >
                {label}
              </button>
            ))}
            {analyticsRange === 'custom' ? (
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  aria-label="From date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  style={{ padding: '6px 8px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)', fontSize: '13px' }}
                />
                <span style={{ fontSize: '13px', color: 'var(--scalifts-muted)' }}>to</span>
                <input
                  type="date"
                  aria-label="To date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  style={{ padding: '6px 8px', border: '1px solid var(--scalifts-border)', background: 'var(--scalifts-ivory)', fontSize: '13px' }}
                />
              </div>
            ) : null}
          </div>
        </div>

        {analyticsError ? (
          <p role="alert" style={{ margin: '0 0 12px', fontSize: '13px', color: '#8b2626' }}>
            {analyticsError}
          </p>
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div style={{ background: 'var(--scalifts-ivory)', border: '1px solid var(--scalifts-border)', padding: '14px' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--scalifts-bronze)' }}>
              Traffic Sources
            </h3>
            {!analytics || analytics.bySource.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--scalifts-muted)' }}>No source data yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
                {analytics.bySource.map((item) => (
                  <div key={item.source} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <span>{item.source}</span>
                    <strong>{item.views}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: 'var(--scalifts-ivory)', border: '1px solid var(--scalifts-border)', padding: '14px' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--scalifts-bronze)' }}>
              Locations (City &amp; Country)
            </h3>
            {!analytics || analytics.byLocation.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--scalifts-muted)' }}>No location data yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
                {analytics.byLocation.map((loc) => (
                  <div key={`${loc.country}-${loc.city}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <span>{loc.city !== 'Unknown' ? `${loc.city}, ${loc.country}` : loc.country}</span>
                    <strong>{loc.views}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: 'var(--scalifts-ivory)', border: '1px solid var(--scalifts-border)', padding: '14px' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--scalifts-bronze)' }}>
              Top Pages
            </h3>
            {!analytics || analytics.byPage.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--scalifts-muted)' }}>No page views yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
                {analytics.byPage.map((page) => (
                  <div key={page.path} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{page.path}</span>
                    <strong>{page.views}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: '16px', background: 'var(--scalifts-ivory)', border: '1px solid var(--scalifts-border)', padding: '14px', overflowX: 'auto' }}>
          <h3 style={{ margin: '0 0 10px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--scalifts-bronze)' }}>
            Recent Visits (Link, Source, Location &amp; IP)
          </h3>
          {!analytics || analytics.recentVisits.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--scalifts-muted)' }}>No visits recorded yet.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--scalifts-border)', color: 'var(--scalifts-muted)' }}>
                  <th style={{ padding: '6px 8px' }}>Time</th>
                  <th style={{ padding: '6px 8px' }}>Visited Link</th>
                  <th style={{ padding: '6px 8px' }}>Source</th>
                  <th style={{ padding: '6px 8px' }}>Location</th>
                  <th style={{ padding: '6px 8px' }}>Device</th>
                  <th style={{ padding: '6px 8px' }}>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {analytics.recentVisits.map((v, idx) => (
                  <tr key={`${v.createdAt}-${v.path}-${idx}`} style={{ borderBottom: '1px solid var(--scalifts-border)' }}>
                    <td style={{ padding: '6px 8px', whiteSpace: 'nowrap', color: 'var(--scalifts-muted)' }}>
                      {new Date(v.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{v.path}</td>
                    <td style={{ padding: '6px 8px' }}>{v.source}</td>
                    <td style={{ padding: '6px 8px' }}>
                      {v.city !== 'Unknown' ? `${v.city}, ${v.country}` : v.country}
                    </td>
                    <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{v.device}</td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{v.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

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
