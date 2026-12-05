import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { analyticsRouter } from './routes/analyticsRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { calendarRouter } from './routes/calendarRoutes.ts';
import { eventRouter } from './routes/eventRoutes.ts';
import { examRouter } from './routes/examRoutes.ts';
import { notificationRouter } from './routes/notificationRoutes.ts';
import { studyPlanRouter } from './routes/studyPlanRoutes.ts';
import { subjectRouter } from './routes/subjectRoutes.ts';
import { workspaceRouter } from './routes/workspaceRoutes.ts';

dotenv.config();

function buildAllowedOrigins(): Set<string> {
  const allowedOrigins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      allowedOrigins.add(new URL(raw).origin);
    } catch {
      // Ignore malformed origin env vars
    }
  }
  return allowedOrigins;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview and Vercel
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
    })
  );

  // Strict origin-checked CORS (never wildcard with credentials)
  const allowedOrigins = buildAllowedOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          const parsed = new URL(origin);
          if (
            allowedOrigins.has(parsed.origin) ||
            parsed.hostname.endsWith('.run.app') ||
            parsed.hostname.endsWith('.vercel.app')
          ) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Rate limiting
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down briefly.' },
  });

  app.use('/api/auth', authLimiter);
  app.use('/api', apiLimiter);

  // Health endpoint (no eager DB query on startup)
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'BoardMate', timestamp: new Date().toISOString() });
  });

  // Mount REST API routers
  app.use('/api', authRouter);
  app.use('/api', workspaceRouter);
  app.use('/api', examRouter);
  app.use('/api', eventRouter);
  app.use('/api', subjectRouter);
  app.use('/api', studyPlanRouter);
  app.use('/api', analyticsRouter);
  app.use('/api', calendarRouter);
  app.use('/api', notificationRouter);

  // JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Standardized error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
