import bcrypt from 'bcryptjs';
import { Router, Response } from 'express';
import { EXAM_PRESETS } from '../../lib/presets.ts';
import {
  AuthRequest,
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  hashToken,
  requireAuth,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../middleware/auth.ts';
import { profileRepository } from '../repositories/profileRepository.ts';
import { userRepository } from '../repositories/userRepository.ts';
import { loginSchema, profileSchema, registerSchema, settingsSchema } from '../validators/schemas.ts';

export const authRouter = Router();

authRouter.post('/auth/register', async (req, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    }

    const { name, email, password, timezone } = parsed.data;
    const existing = await userRepository.findByEmailWithHash(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await userRepository.createWithDefaults({
      name,
      email,
      passwordHash,
      timezone: timezone || 'Asia/Kolkata',
    });

    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, refresh.tokenHash, refresh.expiresAt);
    setAuthCookies(res, accessToken, refresh.token);

    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id),
    ]);

    return res.status(201).json({ user, profile, settings, accessToken });
  } catch (error) {
    if (error instanceof Error && error.message === 'DATABASE_NOT_CONFIGURED') {
      return res.status(503).json({
        error:
          'Database is not configured on this server. Add DATABASE_URL (or SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME) in Vercel Environment Variables, or try Demo Mode.',
      });
    }
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Unable to complete registration right now.' });
  }
});

authRouter.post('/auth/login', async (req, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const { email, password } = parsed.data;
    const existing = await userRepository.findByEmailWithHash(email);
    if (!existing || !existing.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, existing.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      emailVerified: existing.emailVerified,
      timezone: existing.timezone,
      createdAt: existing.createdAt,
    };

    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, refresh.tokenHash, refresh.expiresAt);
    setAuthCookies(res, accessToken, refresh.token);

    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id),
    ]);

    return res.json({ user, profile, settings, accessToken });
  } catch (error) {
    if (error instanceof Error && error.message === 'DATABASE_NOT_CONFIGURED') {
      return res.status(503).json({
        error:
          'Database is not configured on this server. Add DATABASE_URL (or SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME) in Vercel Environment Variables, or try Demo Mode.',
      });
    }
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

authRouter.post('/auth/refresh', async (req, res: Response) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    if (!rawToken || typeof rawToken !== 'string') {
      return res.status(401).json({ error: 'Refresh token missing.' });
    }

    const payload = verifyRefreshToken(rawToken);
    if (!payload) {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Invalid refresh token.' });
    }

    const tokenHash = hashToken(rawToken);
    const stored = await userRepository.findValidRefreshToken(tokenHash);
    if (!stored || stored.userId !== payload.sub) {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Refresh token revoked or expired.' });
    }

    // Rotate refresh token
    await userRepository.revokeRefreshToken(tokenHash);
    const user = await userRepository.findById(stored.userId);
    if (!user) {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Account not found.' });
    }

    const accessToken = signAccessToken(user);
    const nextRefresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, nextRefresh.tokenHash, nextRefresh.expiresAt);
    setAuthCookies(res, accessToken, nextRefresh.token);

    return res.json({ accessToken, user });
  } catch (error) {
    console.error('Refresh error:', error);
    return res.status(500).json({ error: 'Could not refresh session.' });
  }
});

authRouter.post('/auth/logout', async (req, res: Response) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (rawToken && typeof rawToken === 'string') {
      await userRepository.revokeRefreshToken(hashToken(rawToken));
    }
    clearAuthCookies(res);
    return res.json({ ok: true });
  } catch (error) {
    console.error('Logout error:', error);
    clearAuthCookies(res);
    return res.json({ ok: true });
  }
});

authRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id),
    ]);
    return res.json({ user, profile, settings });
  } catch (error) {
    console.error('Auth me error:', error);
    return res.status(500).json({ error: 'Unable to load account profile.' });
  }
});

authRouter.put('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data' });
    }

    const userId = req.authUser!.id;
    const data = parsed.data;

    let updatedUser = req.authUser!;
    if (data.name || data.timezone) {
      const next = await userRepository.updateUser(userId, {
        name: data.name,
        timezone: data.timezone,
      });
      if (next) updatedUser = next;
    }

    const profile = await profileRepository.upsertProfile(userId, {
      board: data.board,
      classLevel: data.classLevel,
      stream: data.stream,
      schoolName: data.schoolName,
      academicSession: data.academicSession,
      examYear: data.examYear,
      dailyStudyHours: data.dailyStudyHours,
      preferredStudyTime: data.preferredStudyTime,
      onboardingCompleted: data.onboardingCompleted ?? true,
    });

    return res.json({ user: updatedUser, profile });
  } catch (error) {
    console.error('Profile update error:', error);
    return res.status(500).json({ error: 'Failed to save student profile.' });
  }
});

authRouter.put('/settings', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings' });
    }
    const settings = await profileRepository.updateSettings(req.authUser!.id, parsed.data);
    return res.json({ settings });
  } catch (error) {
    console.error('Settings update error:', error);
    return res.status(500).json({ error: 'Failed to update settings.' });
  }
});

authRouter.get('/presets', (_req, res: Response) => {
  res.json({ presets: EXAM_PRESETS });
});
