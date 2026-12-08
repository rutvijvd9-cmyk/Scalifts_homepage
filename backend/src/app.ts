import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import type { DataStore } from './db/store.js';
import { createAnalyticsRouter } from './routes/analytics.js';
import { createAuthRouter } from './routes/auth.js';
import { createEnquiriesRouter } from './routes/enquiries.js';
import { createLeadsRouter } from './routes/leads.js';

export function createApp(store: DataStore, options?: { disableRateLimit?: boolean }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // shortcut: inline scripts/styles in prototype HTML require CSP disabled in dev; enforce strict CSP in production
      contentSecurityPolicy: env.NODE_ENV === 'production'
        ? { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }
        : false,
      referrerPolicy: { policy: 'no-referrer' },
    })
  );

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet, noimageindex');
    next();
  });

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send('User-agent: *\nDisallow: /\n');
  });

  const noopLimiter = (_req: Request, _res: Response, next: NextFunction) => next();
  const loginLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false });
  const enquiryLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
  const trackLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({ windowMs: 15 * 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', env: env.NODE_ENV });
  });

  app.use('/api/auth/login', loginLimiter);
  app.use('/api/auth', createAuthRouter(store));
  app.use('/api/enquiries', enquiryLimiter, createEnquiriesRouter(store));
  app.use('/api/leads', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, createLeadsRouter(store));
  app.use('/api/analytics/track', trackLimiter);
  app.use('/api/analytics', createAnalyticsRouter(store));

  if (env.NODE_ENV !== 'production' && env.NODE_ENV !== 'test') {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const siteRoot = path.resolve(__dirname, '..', '..');
    app.use(express.static(siteRoot, { extensions: ['html'] }));
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message === 'Origin not allowed by CORS') {
      res.status(403).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
