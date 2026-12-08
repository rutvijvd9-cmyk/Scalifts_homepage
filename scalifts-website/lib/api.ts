export interface EnquiryPayload {
  formType: 'quick' | 'consultation';
  sourcePage: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  website?: string;
  interest?: string;
  needs?: string[];
  businessType?: string;
  engagement?: string;
  market?: string;
  timeline?: string;
  requirements: string;
}

export interface EnquiryResponse {
  referenceNumber: string;
  leadId: string;
  duplicateDetected: boolean;
  message: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type LeadPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface LeadItem {
  id: string;
  status: LeadStatus;
  priority: LeadPriority;
  notes: string;
  duplicateOfLeadId: string | null;
  createdAt: string;
  updatedAt: string;
  enquiry?: {
    referenceNumber: string;
    name: string;
    email: string;
    company: string | null;
    phone: string | null;
    interest: string | null;
    needs: string[];
    requirements: string;
    formType: string;
    sourcePage: string;
  };
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResponse> {
  const res = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Unable to submit enquiry.');
  return data as EnquiryResponse;
}

export async function login(username: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Login failed.');
  return data as { token: string; user: AuthUser };
}

export async function getMe(token: string): Promise<AuthUser> {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Session invalid.');
  return data as AuthUser;
}

export async function logout(token: string): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function listLeads(
  token: string,
  filters?: { status?: string; priority?: string; q?: string }
): Promise<LeadItem[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.q) params.set('q', filters.q);
  const qs = params.toString();
  const res = await fetch(`/api/leads${qs ? `?${qs}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Unable to load leads.');
  return (data.leads ?? []) as LeadItem[];
}

export async function updateLead(
  token: string,
  id: string,
  patch: { status?: LeadStatus; priority?: LeadPriority; notes?: string }
): Promise<LeadItem> {
  const res = await fetch(`/api/leads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Unable to update lead.');
  return data.lead as LeadItem;
}

export type AnalyticsRange = '24h' | '7d' | '30d' | 'custom';

export interface AnalyticsSummary {
  range: AnalyticsRange;
  from: string;
  to: string;
  totalViews: number;
  bySource: Array<{ source: string; views: number }>;
  byLocation: Array<{ country: string; city: string; views: number }>;
  byPage: Array<{ path: string; views: number }>;
  recentVisits: Array<{
    path: string;
    source: string;
    country: string;
    city: string;
    ipAddress: string;
    device: string;
    createdAt: string;
  }>;
}

export async function deleteLead(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/leads/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || 'Unable to delete enquiry.');
  }
}

export async function getAnalyticsSummary(
  token: string,
  params: { range: AnalyticsRange; from?: string; to?: string }
): Promise<AnalyticsSummary> {
  const qs = new URLSearchParams({ range: params.range });
  if (params.range === 'custom') {
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
  }
  const res = await fetch(`/api/analytics/summary?${qs.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Unable to load analytics.');
  return data as AnalyticsSummary;
}
