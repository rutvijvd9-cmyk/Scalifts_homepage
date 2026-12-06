import type { NextFunction, Request, Response } from 'express';
import type { AuthUser, DataStore } from '../db/store.js';
import { hashToken } from '../security/crypto.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      sessionTokenHash?: string;
    }
  }
}

export function createAuthMiddleware(store: DataStore) {
  const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const tokenHash = hashToken(token);
    const record = await store.findSessionByTokenHash(tokenHash);
    if (!record) {
      res.status(401).json({ error: 'Invalid session.' });
      return;
    }

    if (record.session.revokedAt || record.session.expiresAt.getTime() <= Date.now()) {
      res.status(401).json({ error: 'Session expired or revoked.' });
      return;
    }

    if (!record.user.isActive) {
      res.status(403).json({ error: 'Account disabled.' });
      return;
    }

    req.authUser = record.user;
    req.sessionTokenHash = tokenHash;
    next();
  };

  const requirePermission = (permission: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const user = req.authUser;
      if (!user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (!user.permissions.includes('*') && !user.permissions.includes(permission)) {
        res.status(403).json({ error: 'Insufficient permissions.' });
        return;
      }
      next();
    };
  };

  return { requireAuth, requirePermission };
}
