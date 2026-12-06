import { Router } from 'express';
import { z } from 'zod';
import type { DataStore } from '../db/store.js';
import { sendEnquiryNotifications } from '../notifications/email.js';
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
  requirements: z.string().trim().min(5).max(5000),
  // Honeypot field for bot/spam prevention: must stay empty
  _gotcha: z.string().max(0).optional(),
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
    const enquiryInput = {
      ...data,
      ipHash: req.ip ? hashIp(req.ip) : undefined,
    };
    const result = await store.createEnquiryAndLead(enquiryInput);

    void sendEnquiryNotifications({
      referenceNumber: result.referenceNumber,
      duplicateDetected: Boolean(result.duplicateOfLeadId),
      enquiry: enquiryInput,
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
