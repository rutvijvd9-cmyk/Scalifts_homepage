import crypto from 'node:crypto';
import { Pool } from 'pg';
import { generateReferenceNumber } from '../security/crypto.js';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type LeadPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  roleName: string;
  permissions: string[];
  isActive: boolean;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface CreateEnquiryInput {
  formType: 'quick' | 'consultation';
  sourcePage: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  website?: string;
  interest?: string;
  needs: string[];
  businessType?: string;
  engagement?: string;
  market?: string;
  timeline?: string;
  requirements: string;
  ipHash?: string;
}

export interface EnquiryResult {
  enquiryId: string;
  leadId: string;
  referenceNumber: string;
  duplicateOfLeadId: string | null;
}

export interface LeadRecord {
  id: string;
  enquiryId: string | null;
  assignedTo: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  tags: string[];
  notes: string;
  duplicateOfLeadId: string | null;
  nextFollowUpAt: string | null;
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

export interface PageViewInput {
  path: string;
  source: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  country?: string;
  city?: string;
  ipAddress?: string;
  device?: string;
}

export interface AnalyticsSummary {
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

export interface DataStore {
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findSessionByTokenHash(tokenHash: string): Promise<{ session: SessionRecord; user: AuthUser } | null>;
  createSession(input: { userId: string; tokenHash: string; ipAddress?: string; userAgent?: string; expiresAt: Date }): Promise<void>;
  revokeSession(tokenHash: string): Promise<void>;
  createEnquiryAndLead(input: CreateEnquiryInput): Promise<EnquiryResult>;
  listLeads(filters: { status?: LeadStatus; priority?: LeadPriority; q?: string }): Promise<LeadRecord[]>;
  updateLead(id: string, patch: { status?: LeadStatus; priority?: LeadPriority; assignedTo?: string | null; tags?: string[]; notes?: string; nextFollowUpAt?: string | null }, actorUserId: string): Promise<LeadRecord | null>;
  deleteLead(id: string, actorUserId: string): Promise<boolean>;
  recordPageView(input: PageViewInput): Promise<void>;
  getAnalyticsSummary(from: Date, to: Date): Promise<AnalyticsSummary>;
  logAudit(actorUserId: string | null, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>): Promise<void>;
}

export class PgStore implements DataStore {
  constructor(private readonly pool: Pool) {}

  async findUserByEmail(email: string): Promise<AuthUser | null> {
    const res = await this.pool.query(
      `SELECT u.id, u.email, u.full_name, u.password_hash, u.is_active, r.name AS role_name, r.permissions
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = LOWER($1) LIMIT 1`,
      [email]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      passwordHash: row.password_hash,
      roleName: row.role_name,
      permissions: row.permissions ?? [],
      isActive: row.is_active,
    };
  }

  async findSessionByTokenHash(tokenHash: string): Promise<{ session: SessionRecord; user: AuthUser } | null> {
    const res = await this.pool.query(
      `SELECT s.id AS s_id, s.user_id, s.token_hash, s.expires_at, s.revoked_at,
              u.id AS u_id, u.email, u.full_name, u.password_hash, u.is_active,
              r.name AS role_name, r.permissions
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token_hash = $1 LIMIT 1`,
      [tokenHash]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      session: {
        id: row.s_id,
        userId: row.user_id,
        tokenHash: row.token_hash,
        expiresAt: new Date(row.expires_at),
        revokedAt: row.revoked_at ? new Date(row.revoked_at) : null,
      },
      user: {
        id: row.u_id,
        email: row.email,
        fullName: row.full_name,
        passwordHash: row.password_hash,
        roleName: row.role_name,
        permissions: row.permissions ?? [],
        isActive: row.is_active,
      },
    };
  }

  async createSession(input: { userId: string; tokenHash: string; ipAddress?: string; userAgent?: string; expiresAt: Date }): Promise<void> {
    await this.pool.query(
      `INSERT INTO sessions (user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [input.userId, input.tokenHash, input.ipAddress ?? null, input.userAgent ?? null, input.expiresAt]
    );
    await this.pool.query(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [input.userId]);
  }

  async revokeSession(tokenHash: string): Promise<void> {
    await this.pool.query(`UPDATE sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL`, [tokenHash]);
  }

  async createEnquiryAndLead(input: CreateEnquiryInput): Promise<EnquiryResult> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const dupRes = await client.query(
        `SELECT l.id FROM leads l
         JOIN enquiries e ON e.id = l.enquiry_id
         WHERE LOWER(e.email) = LOWER($1) AND e.created_at > NOW() - INTERVAL '24 hours'
         ORDER BY e.created_at ASC LIMIT 1`,
        [input.email]
      );
      const duplicateOfLeadId: string | null = dupRes.rows[0]?.id ?? null;
      const referenceNumber = generateReferenceNumber();

      const enqRes = await client.query(
        `INSERT INTO enquiries (
           reference_number, form_type, source_page, name, email, company, phone, website,
           interest, needs, business_type, engagement, market, timeline, requirements, ip_hash
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         RETURNING id`,
        [
          referenceNumber, input.formType, input.sourcePage, input.name, input.email,
          input.company ?? null, input.phone ?? null, input.website ?? null,
          input.interest ?? null, input.needs, input.businessType ?? null,
          input.engagement ?? null, input.market ?? null, input.timeline ?? null,
          input.requirements, input.ipHash ?? null,
        ]
      );
      const enquiryId: string = enqRes.rows[0].id;

      const leadRes = await client.query(
        `INSERT INTO leads (enquiry_id, status, priority, duplicate_of_lead_id)
         VALUES ($1, 'new', $2, $3) RETURNING id`,
        [enquiryId, input.formType === 'consultation' ? 'high' : 'medium', duplicateOfLeadId]
      );
      const leadId: string = leadRes.rows[0].id;

      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
         VALUES (NULL, 'enquiry.created', 'lead', $1, $2)`,
        [leadId, JSON.stringify({ referenceNumber, formType: input.formType, duplicateOfLeadId })]
      );

      await client.query('COMMIT');
      return { enquiryId, leadId, referenceNumber, duplicateOfLeadId };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async listLeads(filters: { status?: LeadStatus; priority?: LeadPriority; q?: string }): Promise<LeadRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filters.status) {
      params.push(filters.status);
      clauses.push(`l.status = $${params.length}`);
    }
    if (filters.priority) {
      params.push(filters.priority);
      clauses.push(`l.priority = $${params.length}`);
    }
    if (filters.q) {
      params.push(`%${filters.q}%`);
      clauses.push(`(e.name ILIKE $${params.length} OR e.email ILIKE $${params.length} OR e.reference_number ILIKE $${params.length} OR COALESCE(e.company, '') ILIKE $${params.length})`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await this.pool.query(
      `SELECT l.*, e.reference_number, e.name AS e_name, e.email AS e_email, e.company AS e_company,
              e.phone AS e_phone, e.interest AS e_interest, e.needs AS e_needs,
              e.requirements AS e_requirements, e.form_type AS e_form_type, e.source_page AS e_source_page
       FROM leads l
       LEFT JOIN enquiries e ON e.id = l.enquiry_id
       ${where}
       ORDER BY l.created_at DESC LIMIT 100`,
      params
    );
    return res.rows.map((r) => ({
      id: r.id,
      enquiryId: r.enquiry_id,
      assignedTo: r.assigned_to,
      status: r.status,
      priority: r.priority,
      tags: r.tags ?? [],
      notes: r.notes ?? '',
      duplicateOfLeadId: r.duplicate_of_lead_id,
      nextFollowUpAt: r.next_follow_up_at ? new Date(r.next_follow_up_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      enquiry: r.reference_number ? {
        referenceNumber: r.reference_number,
        name: r.e_name,
        email: r.e_email,
        company: r.e_company,
        phone: r.e_phone ?? null,
        interest: r.e_interest,
        needs: r.e_needs ?? [],
        requirements: r.e_requirements ?? '',
        formType: r.e_form_type,
        sourcePage: r.e_source_page,
      } : undefined,
    }));
  }

  async updateLead(
    id: string,
    patch: { status?: LeadStatus; priority?: LeadPriority; assignedTo?: string | null; tags?: string[]; notes?: string; nextFollowUpAt?: string | null },
    actorUserId: string
  ): Promise<LeadRecord | null> {
    const sets: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [];
    const map: Array<[keyof typeof patch, string]> = [
      ['status', 'status'],
      ['priority', 'priority'],
      ['assignedTo', 'assigned_to'],
      ['tags', 'tags'],
      ['notes', 'notes'],
      ['nextFollowUpAt', 'next_follow_up_at'],
    ];
    for (const [key, col] of map) {
      if (patch[key] !== undefined) {
        params.push(patch[key]);
        sets.push(`${col} = $${params.length}`);
      }
    }
    params.push(id);
    const res = await this.pool.query(
      `UPDATE leads SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!res.rows[0]) return null;
    await this.logAudit(actorUserId, 'lead.updated', 'lead', id, patch);
    const leads = await this.listLeads({});
    return leads.find((l) => l.id === id) ?? null;
  }

  async deleteLead(id: string, actorUserId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(`DELETE FROM leads WHERE id = $1 RETURNING enquiry_id`, [id]);
      if (!res.rows[0]) {
        await client.query('ROLLBACK');
        return false;
      }
      const enquiryId: string | null = res.rows[0].enquiry_id ?? null;
      if (enquiryId) {
        await client.query(`DELETE FROM enquiries WHERE id = $1`, [enquiryId]);
      }
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES ($1, 'lead.deleted', 'lead', $2, $3)`,
        [actorUserId, id, JSON.stringify({ enquiryId })]
      );
      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async recordPageView(input: PageViewInput): Promise<void> {
    await this.pool.query(
      `INSERT INTO page_views (path, source, referrer, utm_source, utm_medium, utm_campaign, country, city, ip_address, device)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        input.path,
        input.source,
        input.referrer ?? null,
        input.utmSource ?? null,
        input.utmMedium ?? null,
        input.utmCampaign ?? null,
        input.country ?? null,
        input.city ?? null,
        input.ipAddress ?? null,
        input.device ?? null,
      ]
    );
  }

  async getAnalyticsSummary(from: Date, to: Date): Promise<AnalyticsSummary> {
    const [totalRes, sourceRes, locRes, pageRes, recentRes] = await Promise.all([
      this.pool.query(
        `SELECT COUNT(*)::int AS total FROM page_views WHERE created_at >= $1 AND created_at <= $2`,
        [from, to]
      ),
      this.pool.query(
        `SELECT source, COUNT(*)::int AS views
         FROM page_views
         WHERE created_at >= $1 AND created_at <= $2
         GROUP BY source
         ORDER BY views DESC, source ASC
         LIMIT 25`,
        [from, to]
      ),
      this.pool.query(
        `SELECT COALESCE(NULLIF(country, ''), 'Unknown') AS country,
                COALESCE(NULLIF(city, ''), 'Unknown') AS city,
                COUNT(*)::int AS views
         FROM page_views
         WHERE created_at >= $1 AND created_at <= $2
         GROUP BY country, city
         ORDER BY views DESC, country ASC, city ASC
         LIMIT 30`,
        [from, to]
      ),
      this.pool.query(
        `SELECT path, COUNT(*)::int AS views
         FROM page_views
         WHERE created_at >= $1 AND created_at <= $2
         GROUP BY path
         ORDER BY views DESC, path ASC
         LIMIT 20`,
        [from, to]
      ),
      this.pool.query(
        `SELECT path,
                source,
                COALESCE(NULLIF(country, ''), 'Unknown') AS country,
                COALESCE(NULLIF(city, ''), 'Unknown') AS city,
                COALESCE(NULLIF(ip_address, ''), 'Unknown') AS ip_address,
                COALESCE(NULLIF(device, ''), 'Unknown') AS device,
                created_at
         FROM page_views
         WHERE created_at >= $1 AND created_at <= $2
         ORDER BY created_at DESC
         LIMIT 50`,
        [from, to]
      ),
    ]);

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      totalViews: totalRes.rows[0]?.total ?? 0,
      bySource: sourceRes.rows.map((r) => ({ source: r.source, views: r.views })),
      byLocation: locRes.rows.map((r) => ({ country: r.country, city: r.city, views: r.views })),
      byPage: pageRes.rows.map((r) => ({ path: r.path, views: r.views })),
      recentVisits: recentRes.rows.map((r) => ({
        path: r.path,
        source: r.source,
        country: r.country,
        city: r.city,
        ipAddress: r.ip_address,
        device: r.device,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
  }

  async logAudit(actorUserId: string | null, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}): Promise<void> {
    await this.pool.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES ($1,$2,$3,$4,$5)`,
      [actorUserId, action, entityType, entityId, JSON.stringify(metadata)]
    );
  }
}

export class MemoryStore implements DataStore {
  users = new Map<string, AuthUser>();
  sessions = new Map<string, SessionRecord>();
  enquiries = new Map<string, CreateEnquiryInput & { id: string; referenceNumber: string; createdAt: Date }>();
  leads = new Map<string, LeadRecord>();
  pageViews: Array<PageViewInput & { createdAt: Date }> = [];
  audits: Array<{ actorUserId: string | null; action: string; entityType: string; entityId: string; metadata: Record<string, unknown> }> = [];

  async findUserByEmail(email: string): Promise<AuthUser | null> {
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email.toLowerCase()) return u;
    }
    return null;
  }

  async findSessionByTokenHash(tokenHash: string): Promise<{ session: SessionRecord; user: AuthUser } | null> {
    const session = this.sessions.get(tokenHash);
    if (!session) return null;
    const user = this.users.get(session.userId);
    if (!user) return null;
    return { session, user };
  }

  async createSession(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void> {
    this.sessions.set(input.tokenHash, {
      id: crypto.randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
  }

  async revokeSession(tokenHash: string): Promise<void> {
    const s = this.sessions.get(tokenHash);
    if (s) s.revokedAt = new Date();
  }

  async createEnquiryAndLead(input: CreateEnquiryInput): Promise<EnquiryResult> {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    let duplicateOfLeadId: string | null = null;
    for (const lead of this.leads.values()) {
      const enq = lead.enquiryId ? this.enquiries.get(lead.enquiryId) : undefined;
      if (enq && enq.email.toLowerCase() === input.email.toLowerCase() && enq.createdAt.getTime() >= cutoff) {
        duplicateOfLeadId = lead.id;
        break;
      }
    }

    const enquiryId = crypto.randomUUID();
    const referenceNumber = generateReferenceNumber();
    this.enquiries.set(enquiryId, { ...input, id: enquiryId, referenceNumber, createdAt: new Date() });

    const leadId = crypto.randomUUID();
    const now = new Date().toISOString();
    this.leads.set(leadId, {
      id: leadId,
      enquiryId,
      assignedTo: null,
      status: 'new',
      priority: input.formType === 'consultation' ? 'high' : 'medium',
      tags: [],
      notes: '',
      duplicateOfLeadId,
      nextFollowUpAt: null,
      createdAt: now,
      updatedAt: now,
      enquiry: {
        referenceNumber,
        name: input.name,
        email: input.email,
        company: input.company ?? null,
        phone: input.phone ?? null,
        interest: input.interest ?? null,
        needs: input.needs,
        requirements: input.requirements,
        formType: input.formType,
        sourcePage: input.sourcePage,
      },
    });
    await this.logAudit(null, 'enquiry.created', 'lead', leadId, { referenceNumber, duplicateOfLeadId });
    return { enquiryId, leadId, referenceNumber, duplicateOfLeadId };
  }

  async listLeads(filters: { status?: LeadStatus; priority?: LeadPriority; q?: string }): Promise<LeadRecord[]> {
    return [...this.leads.values()].filter((l) => {
      if (filters.status && l.status !== filters.status) return false;
      if (filters.priority && l.priority !== filters.priority) return false;
      if (filters.q) {
        const q = filters.q.toLowerCase();
        const hay = `${l.enquiry?.name ?? ''} ${l.enquiry?.email ?? ''} ${l.enquiry?.referenceNumber ?? ''} ${l.enquiry?.company ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  async updateLead(
    id: string,
    patch: { status?: LeadStatus; priority?: LeadPriority; assignedTo?: string | null; tags?: string[]; notes?: string; nextFollowUpAt?: string | null },
    actorUserId: string
  ): Promise<LeadRecord | null> {
    const existing = this.leads.get(id);
    if (!existing) return null;
    const updated: LeadRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.leads.set(id, updated);
    await this.logAudit(actorUserId, 'lead.updated', 'lead', id, patch);
    return updated;
  }

  async deleteLead(id: string, actorUserId: string): Promise<boolean> {
    const existing = this.leads.get(id);
    if (!existing) return false;
    this.leads.delete(id);
    if (existing.enquiryId) this.enquiries.delete(existing.enquiryId);
    await this.logAudit(actorUserId, 'lead.deleted', 'lead', id, { enquiryId: existing.enquiryId });
    return true;
  }

  async recordPageView(input: PageViewInput): Promise<void> {
    this.pageViews.push({ ...input, createdAt: new Date() });
  }

  async getAnalyticsSummary(from: Date, to: Date): Promise<AnalyticsSummary> {
    const filtered = this.pageViews.filter((v) => v.createdAt >= from && v.createdAt <= to);
    const sourceMap = new Map<string, number>();
    const locMap = new Map<string, { country: string; city: string; views: number }>();
    const pageMap = new Map<string, number>();

    for (const v of filtered) {
      sourceMap.set(v.source, (sourceMap.get(v.source) ?? 0) + 1);
      const country = v.country?.trim() || 'Unknown';
      const city = v.city?.trim() || 'Unknown';
      const locKey = `${country}\0${city}`;
      const existingLoc = locMap.get(locKey);
      if (existingLoc) existingLoc.views += 1;
      else locMap.set(locKey, { country, city, views: 1 });
      pageMap.set(v.path, (pageMap.get(v.path) ?? 0) + 1);
    }

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      totalViews: filtered.length,
      bySource: [...sourceMap.entries()]
        .map(([source, views]) => ({ source, views }))
        .sort((a, b) => b.views - a.views || a.source.localeCompare(b.source))
        .slice(0, 25),
      byLocation: [...locMap.values()]
        .sort((a, b) => b.views - a.views || a.country.localeCompare(b.country))
        .slice(0, 30),
      byPage: [...pageMap.entries()]
        .map(([path, views]) => ({ path, views }))
        .sort((a, b) => b.views - a.views || a.path.localeCompare(b.path))
        .slice(0, 20),
      recentVisits: [...filtered]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 50)
        .map((v) => ({
          path: v.path,
          source: v.source,
          country: v.country?.trim() || 'Unknown',
          city: v.city?.trim() || 'Unknown',
          ipAddress: v.ipAddress?.trim() || 'Unknown',
          device: v.device?.trim() || 'Unknown',
          createdAt: v.createdAt.toISOString(),
        })),
    };
  }

  async logAudit(actorUserId: string | null, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}): Promise<void> {
    this.audits.push({ actorUserId, action, entityType, entityId, metadata });
  }
}
