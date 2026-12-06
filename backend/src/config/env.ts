import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default('postgresql://scalifts:scalifts_dev_password@localhost:5432/scalifts'),
  CORS_ORIGIN: z.string().default('http://localhost:4000,http://localhost:8000'),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(12),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('Scalifts <onboarding@resend.dev>'),
  NOTIFY_EMAIL: z.string().optional(),
});

export const env = envSchema.parse(process.env);
