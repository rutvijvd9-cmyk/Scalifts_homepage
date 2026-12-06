import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { DataStore } from '../db/store.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { generateSessionToken, hashToken, verifyPassword } from '../security/crypto.js';

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(200),
});

export function createAuthRouter(store: DataStore): Router {
  const router = Router();
  const { requireAuth } = createAuthMiddleware(store);

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const user = await store.findUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled.' });
      return;
    }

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
    if (req.sessionTokenHash) {
      await store.revokeSession(req.sessionTokenHash);
      await store.logAudit(req.authUser?.id ?? null, 'auth.logout', 'user', req.authUser?.id ?? '');
    }
    res.status(204).send();
  });

  router.get('/me', requireAuth, (req, res) => {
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
