import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default('postgresql://scalifts:scalifts_dev_password@localhost:5432/scalifts'),
  CORS_ORIGIN: z.string().default('http://localhost:4000,http://localhost:8000'),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(12),
  ADMIN_USERNAME: z.string().trim().min(3).optional(),
  ADMIN_EMAIL: z.string().trim().min(3).optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
});

export const env = envSchema.parse(process.env);
