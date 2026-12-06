import { Router } from 'express';
import { z } from 'zod';
import type { DataStore, LeadPriority, LeadStatus } from '../db/store.js';
import { createAuthMiddleware } from '../middleware/auth.js';

const statusValues = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const;
const priorityValues = ['low', 'medium', 'high', 'urgent'] as const;

const listQuerySchema = z.object({
  status: z.enum(statusValues).optional(),
  priority: z.enum(priorityValues).optional(),
  q: z.string().trim().max(120).optional(),
});

const patchLeadSchema = z.object({
  status: z.enum(statusValues).optional(),
  priority: z.enum(priorityValues).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  notes: z.string().max(10000).optional(),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
});

export function createLeadsRouter(store: DataStore): Router {
  const router = Router();
  const { requireAuth, requirePermission } = createAuthMiddleware(store);

  router.get('/', requireAuth, requirePermission('leads:read'), async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters.' });
      return;
    }
    const leads = await store.listLeads({
      status: parsed.data.status as LeadStatus | undefined,
      priority: parsed.data.priority as LeadPriority | undefined,
      q: parsed.data.q,
    });
    res.json({ leads });
  });

  router.patch('/:id', requireAuth, requirePermission('leads:write'), async (req, res) => {
    const parsed = patchLeadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid lead update payload.', details: parsed.error.flatten().fieldErrors });
      return;
    }

    if (parsed.data.assignedTo !== undefined) {
      const perms = req.authUser?.permissions ?? [];
      if (!perms.includes('*') && !perms.includes('leads:assign')) {
        res.status(403).json({ error: 'Insufficient permissions to assign leads.' });
        return;
      }
    }

    const updated = await store.updateLead(String(req.params.id), parsed.data, req.authUser!.id);
    if (!updated) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    res.json({ lead: updated });
  });

  router.delete('/:id', requireAuth, requirePermission('leads:delete'), async (req, res) => {
    const deleted = await store.deleteLead(String(req.params.id), req.authUser!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    res.status(204).send();
  });

  return router;
}
