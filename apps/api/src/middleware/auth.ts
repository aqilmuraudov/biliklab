import { createMiddleware } from 'hono/factory';
import { verifyJwt } from '../lib/crypto';
import { errorResponse } from '../lib/errors';
import type { AppEnv } from '../types/env';

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(c, 401, 'UNAUTHORIZED', 'Giriş tokeni tələb olunur');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return errorResponse(c, 401, 'UNAUTHORIZED', 'Giriş tokeni boşdur');
  }

  const claims = await verifyJwt(token, c.env.JWT_SECRET);
  if (!claims) {
    return errorResponse(c, 401, 'INVALID_TOKEN', 'Token etibarsızdır və ya vaxtı bitib');
  }

  c.set('userId', claims.sub);
  c.set('studentUid', claims.studentUid);
  c.set('role', claims.role);

  await next();
});

export const optionalAuth = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const claims = await verifyJwt(token, c.env.JWT_SECRET);
        if (claims) {
          c.set('userId', claims.sub);
          c.set('studentUid', claims.studentUid);
          c.set('role', claims.role);
        }
      } catch {
        // Silently ignore invalid/expired tokens for optional auth routes
      }
    }
  }

  await next();
});
