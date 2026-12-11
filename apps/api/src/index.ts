import { and, eq, gte, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import * as schema from './db/schema';
import { AppError, errorResponse } from './lib/errors';
import { createDb } from './lib/user-mapper';
import { aiRoutes } from './routes/ai';
import { activityRoutes } from './routes/activity';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { billingRoutes } from './routes/billing';
import { curriculumRoutes } from './routes/curriculum';
import { dashboardRoutes } from './routes/dashboard';
import { diagnosticRoutes } from './routes/diagnostic';
import { examDebriefRoutes } from './routes/exam-debrief';
import { examRoutes } from './routes/exams';
import { knowledgeRoutes } from './routes/knowledge';
import { majorsRoutes } from './routes/majors';
import { parentRoutes } from './routes/parent';
import { practiceRoutes } from './routes/practice';
import { syncRoutes } from './routes/sync';
import { rateLimit } from './middleware/rateLimit';
import type { AppEnv, Env } from './types/env';

const app = new Hono<AppEnv>();

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

app.use('*', async (c, next) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    c.header(name, value);
  }
  await next();
});

app.use(
  '*',
  cors({
    origin: (origin, c) => {
      const env = c.env as Env | undefined;
      const configured = env?.ALLOWED_ORIGINS?.trim();
      if (!configured || configured === '*') {
        return '*';
      }
      const allowed = configured
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      if (allowed.includes('*')) {
        return '*';
      }
      if (origin && allowed.includes(origin)) {
        return origin;
      }
      return allowed[0] ?? '';
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(
  '/api/v1/admin/*',
  rateLimit({ keyPrefix: 'admin', limit: 40, windowSeconds: 60 })
);

app.use(
  '/api/v1/auth/admin-login',
  rateLimit({ keyPrefix: 'auth-admin-login', limit: 10, windowSeconds: 60 })
);

app.use(
  '/api/v1/auth/send-verification',
  rateLimit({ keyPrefix: 'auth-send-verification', limit: 10, windowSeconds: 60 })
);

app.use(
  '/api/v1/auth/*',
  rateLimit({ keyPrefix: 'auth', limit: 60, windowSeconds: 60 })
);

app.onError((err, c) => {
  if (err instanceof AppError) {
    return errorResponse(c, err.status, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return errorResponse(
      c,
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Daxil edilən məlumatlar yanlışdır',
      err.flatten()
    );
  }

  if (err instanceof HTTPException) {
    return errorResponse(c, err.status, 'HTTP_ERROR', err.message);
  }

  console.error('Unhandled API error:', err);
  return errorResponse(
    c,
    500,
    'INTERNAL_SERVER_ERROR',
    'Serverdə gözlənilməz xəta baş verdi'
  );
});

app.notFound((c) =>
  errorResponse(c, 404, 'NOT_FOUND', `Marşrut tapılmadı: ${c.req.method} ${c.req.path}`)
);

app.get('/health', async (c) => {
  try {
    const dbCheck = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    return c.json(
      {
        ok: dbCheck?.ok === 1,
        service: 'biliklab-api',
        environment: c.env.ENVIRONMENT,
        db: dbCheck?.ok === 1 ? 'connected' : 'degraded',
        timestamp: new Date().toISOString(),
      },
      200
    );
  } catch (err) {
    console.error('Healthcheck DB failure:', err);
    return errorResponse(c, 503, 'DB_UNAVAILABLE', 'Verilənlər bazası əlçatan deyil');
  }
});

app.route('/api/v1/auth', authRoutes);
app.route('/api/v1/parent', parentRoutes);
app.route('/api/v1/curriculum', curriculumRoutes);
app.route('/api/v1/diagnostic', diagnosticRoutes);
app.route('/api/v1/practice', practiceRoutes);
app.route('/api/v1/dashboard', dashboardRoutes);
app.route('/api/v1/activity', activityRoutes);
app.route('/api/v1/ai', aiRoutes);
app.route('/api/v1/exams', examRoutes);
app.route('/api/v1/exams', examDebriefRoutes);
app.route('/api/v1/sync', syncRoutes);
app.route('/api/v1/billing', billingRoutes);
app.route('/api/v1/admin/knowledge', knowledgeRoutes);
app.route('/api/v1/admin', adminRoutes);
app.route('/api/v1/majors', majorsRoutes);

const scheduled: ExportedHandlerScheduledHandler<Env> = async (controller, env, _ctx) => {
  const db = createDb(env.DB);
  const nowIso = new Date().toISOString();
  const bakuSevenDaysAgoMs = Date.now() + 4 * 60 * 60 * 1000 - 6 * 24 * 60 * 60 * 1000;
  const sinceDate = new Date(bakuSevenDaysAgoMs).toISOString().slice(0, 10);

  const verifiedLinks = await db
    .select({
      linkId: schema.parentLinks.id,
      userId: schema.parentLinks.userId,
      studentUid: schema.parentLinks.studentUid,
      parentPhoneE164: schema.parentLinks.parentPhoneE164,
      parentPortalToken: schema.parentLinks.parentPortalToken,
      reportFrequency: schema.parentLinks.reportFrequency,
      studentName: schema.users.fullName,
      streakDays: schema.users.streakDays,
      totalXp: schema.users.totalXp,
    })
    .from(schema.parentLinks)
    .innerJoin(schema.users, eq(schema.parentLinks.userId, schema.users.id))
    .where(
      and(
        eq(schema.parentLinks.isVerified, 1),
        eq(schema.parentLinks.isLocked, 1),
        inArray(schema.parentLinks.reportFrequency, ['weekly', 'every_3_days'])
      )
    )
    .all();

  if (verifiedLinks.length === 0) {
    return;
  }

  for (const item of verifiedLinks) {
    const weeklyAgg = await db
      .select({
        studyMinutes: sql<number>`COALESCE(SUM(${schema.dailyActivity.studyMinutes}), 0)`,
        questionsSolved: sql<number>`COALESCE(SUM(${schema.dailyActivity.questionsSolved}), 0)`,
        correctAnswers: sql<number>`COALESCE(SUM(${schema.dailyActivity.correctAnswers}), 0)`,
        lessonsCompleted: sql<number>`COALESCE(SUM(${schema.dailyActivity.lessonsCompleted}), 0)`,
      })
      .from(schema.dailyActivity)
      .where(
        and(
          eq(schema.dailyActivity.userId, item.userId),
          gte(schema.dailyActivity.activityDate, sinceDate)
        )
      )
      .get();

    const portalUrl = `${env.APP_URL.replace(/\/+$/, '')}/p/${item.parentPortalToken}`;

    await db.insert(schema.parentNotificationsLog).values({
      id: crypto.randomUUID(),
      parentLinkId: item.linkId,
      userId: item.userId,
      channel: 'whatsapp',
      notificationType: 'weekly_report',
      payloadJson: JSON.stringify({
        cron: controller.cron,
        scheduledTime: new Date(controller.scheduledTime).toISOString(),
        studentUid: item.studentUid,
        studentName: item.studentName,
        streakDays: item.streakDays,
        totalXp: item.totalXp,
        weeklySummary: {
          studyMinutes: weeklyAgg?.studyMinutes ?? 0,
          questionsSolved: weeklyAgg?.questionsSolved ?? 0,
          correctAnswers: weeklyAgg?.correctAnswers ?? 0,
          lessonsCompleted: weeklyAgg?.lessonsCompleted ?? 0,
        },
        portalUrl,
      }),
      deliveryStatus: 'queued',
      sentAt: nowIso,
    });
  }
};

export default {
  fetch: app.fetch,
  scheduled,
};
