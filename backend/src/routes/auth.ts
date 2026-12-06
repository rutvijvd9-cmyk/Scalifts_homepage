import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { DataStore } from '../db/store.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { generateSessionToken, hashPassword, hashToken, verifyPassword } from '../security/crypto.js';

const loginSchema = z.object({
  username: z.string().trim().min(3).max(255).optional(),
  email: z.string().trim().min(3).max(255).optional(),
  password: z.string().min(1).max(200),
}).refine((v) => Boolean(v.username || v.email), {
  message: 'Username or email is required.',
});

const DUMMY_HASH = hashPassword('dummy-constant-time-work-factor');
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export function createAuthRouter(store: DataStore): Router {
  const router = Router();
  const { requireAuth } = createAuthMiddleware(store);
  const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

  router.post('/login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid username and password are required.' });
      return;
    }

    const identifier = (parsed.data.username || parsed.data.email || '').trim();
    const key = identifier.toLowerCase();
    const now = Date.now();
    const record = failedAttempts.get(key);
    if (record && record.lockedUntil > now) {
      res.status(429).json({ error: 'Too many failed login attempts. Try again later.' });
      return;
    }

    const user = await store.findUserByEmail(identifier);
    const passwordValid = user
      ? verifyPassword(parsed.data.password, user.passwordHash)
      : (verifyPassword(parsed.data.password, DUMMY_HASH), false);

    if (!user || !passwordValid) {
      const expiredLock = Boolean(record && record.lockedUntil > 0 && record.lockedUntil <= now);
      const nextCount = (expiredLock ? 0 : record?.count ?? 0) + 1;
      const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0;
      failedAttempts.set(key, { count: nextCount, lockedUntil });
      if (lockedUntil) {
        await store.logAudit(user?.id ?? null, 'auth.lockout', 'user', key, { attempts: nextCount });
      }
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled.' });
      return;
    }

    failedAttempts.delete(key);

    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000);

    await store.createSession({
      userId: user.id,
      tokenHash,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      expiresAt,
    });
    await store.logAudit(user.id, 'auth.login', 'user', user.id, { role: user.roleName });

    res.json({
      token,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.roleName,
        permissions: user.permissions,
      },
    });
  });

  router.post('/logout', requireAuth, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.sessionTokenHash) {
      await store.revokeSession(req.sessionTokenHash);
      await store.logAudit(req.authUser?.id ?? null, 'auth.logout', 'user', req.authUser?.id ?? '');
    }
    res.status(204).send();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const u = req.authUser!;
    res.json({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.roleName,
      permissions: u.permissions,
    });
  });

  return router;
}
