import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { verifyFirebaseIdToken } from '../../lib/firebase-admin.ts';
import { User } from '../../types/boardmate.ts';
import { userRepository } from '../repositories/userRepository.ts';

const ACCESS_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || crypto.randomBytes(32).toString('hex');

export const ACCESS_COOKIE_NAME = 'bm_access_token';
export const REFRESH_COOKIE_NAME = 'bm_refresh_token';

export interface AuthRequest extends Request {
  authUser?: User;
}

interface AccessPayload {
  sub: string;
  email: string;
  type: 'access';
}

interface RefreshPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}

export function signAccessToken(user: Pick<User, 'id' | 'email'>): string {
  return jwt.sign({ sub: user.id, email: user.email, type: 'access' } satisfies AccessPayload, ACCESS_SECRET, {
    expiresIn: '2h',
  });
}

export function signRefreshToken(userId: string): { token: string; tokenHash: string; expiresAt: Date } {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: userId, jti, type: 'refresh' } satisfies RefreshPayload, REFRESH_SECRET, {
    expiresIn: '14d',
  });
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  return { token, tokenHash, expiresAt };
}

export function verifyRefreshToken(token: string): RefreshPayload | null {
  try {
    const decoded = jwt.verify(token, REFRESH_SECRET) as RefreshPayload;
    if (decoded.type !== 'refresh' || !decoded.sub) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.APP_URL?.startsWith('https://'));
  const baseAttrs = isSecure
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/'
    : 'HttpOnly; SameSite=Lax; Path=/';

  res.setHeader('Set-Cookie', [
    `${ACCESS_COOKIE_NAME}=${encodeURIComponent(accessToken)}; Max-Age=7200; ${baseAttrs}`,
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(refreshToken)}; Max-Age=1209600; ${baseAttrs}`,
  ]);
}

export function clearAuthCookies(res: Response): void {
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.APP_URL?.startsWith('https://'));
  const baseAttrs = isSecure
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/'
    : 'HttpOnly; SameSite=Lax; Path=/';

  res.setHeader('Set-Cookie', [
    `${ACCESS_COOKIE_NAME}=; Max-Age=0; ${baseAttrs}`,
    `${REFRESH_COOKIE_NAME}=; Max-Age=0; ${baseAttrs}`,
  ]);
}

function isOriginSafeForMutation(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return true;
  if (req.headers['x-requested-with'] === 'BoardMate') return true;
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME] || null;
  const token = bearerToken || cookieToken;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  // Enforce CSRF origin/header verification when authenticating via cookie on state changes
  if (!bearerToken && cookieToken && !isOriginSafeForMutation(req)) {
    return res.status(403).json({ error: 'Cross-origin request rejected.' });
  }

  // 1. Try BoardMate JWT first
  try {
    const decoded = jwt.verify(token, ACCESS_SECRET) as AccessPayload;
    if (decoded.type === 'access' && decoded.sub) {
      const user = await userRepository.findById(decoded.sub);
      if (user) {
        req.authUser = user;
        return next();
      }
    }
  } catch {
    // Fall through to Firebase ID Token check
  }

  // 2. Try Firebase ID Token verification (for Google Sign-In)
  if (bearerToken) {
    try {
      const firebaseDecoded = await verifyFirebaseIdToken(bearerToken);
      const email = firebaseDecoded.email || `${firebaseDecoded.uid}@users.boardmate.app`;
      const name = firebaseDecoded.name || email.split('@')[0];
      const user = await userRepository.upsertFromFirebase({
        firebaseUid: firebaseDecoded.uid,
        email,
        name,
        emailVerified: Boolean(firebaseDecoded.email_verified),
      });
      req.authUser = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
    }
  }

  return res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | undefined): id is string {
  return Boolean(id && UUID_REGEX.test(id));
}
