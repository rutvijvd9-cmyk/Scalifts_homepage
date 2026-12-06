import { Router } from 'express';
import { z } from 'zod';
import type { DataStore } from '../db/store.js';
import { hashIp } from '../security/crypto.js';

const optionalTrimmed = (max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(max).optional());

const enquirySchema = z.object({
  formType: z.enum(['quick', 'consultation']).default('quick'),
  sourcePage: z.string().trim().min(1).max(255).default('unknown'),
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  company: optionalTrimmed(200),
  phone: optionalTrimmed(40),
  website: optionalTrimmed(255),
  interest: optionalTrimmed(150),
  needs: z.array(z.string().trim().max(100)).max(20).default([]),
  businessType: optionalTrimmed(100),
  engagement: optionalTrimmed(100),
  market: optionalTrimmed(150),
  timeline: optionalTrimmed(100),
  requirements: z.string().trim().max(5000).default(''),
  // Honeypot field for bot/spam prevention: must stay empty
  _gotcha: z.string().max(0).optional(),
}).superRefine((data, ctx) => {
  if (data.formType === 'quick' && data.requirements.length < 5) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['requirements'],
      message: 'Please enter at least 5 characters describing your requirements.',
    });
  }
  if (data.formType === 'consultation' && data.requirements.length === 0 && data.needs.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['needs'],
      message: 'Select at least one capability or describe your goals.',
    });
  }
});

export function createEnquiriesRouter(store: DataStore): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please check your enquiry details.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { _gotcha: _, ...data } = parsed.data;
    const result = await store.createEnquiryAndLead({
      ...data,
      requirements: data.requirements || 'To be discussed',
      ipHash: req.ip ? hashIp(req.ip) : undefined,
    });

    res.status(201).json({
      referenceNumber: result.referenceNumber,
      leadId: result.leadId,
      duplicateDetected: Boolean(result.duplicateOfLeadId),
      message: 'Enquiry received. Our team will review your requirements shortly.',
    });
  });

  return router;
}
