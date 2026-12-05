var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/server/app.ts
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";

// src/server/routes/analyticsRoutes.ts
import { Router } from "express";

// src/server/middleware/auth.ts
import crypto from "crypto";
import jwt from "jsonwebtoken";

// src/lib/firebase-admin.ts
import fs from "fs";
import path from "path";
function resolveFirebaseProjectId() {
  if (process.env.FIREBASE_PROJECT_ID) return process.env.FIREBASE_PROJECT_ID;
  try {
    const configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      return parsed.projectId;
    }
  } catch {
  }
  return void 0;
}
async function verifyFirebaseIdToken(token) {
  const { initializeApp, getApps } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  if (!getApps().length) {
    const projectId = resolveFirebaseProjectId();
    initializeApp(projectId ? { projectId } : void 0);
  }
  return getAuth().verifyIdToken(token);
}

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  boards: () => boards,
  chapters: () => chapters,
  emailVerificationTokens: () => emailVerificationTokens,
  examPresets: () => examPresets,
  examinations: () => examinations,
  importantDates: () => importantDates,
  notifications: () => notifications,
  passwordResetTokens: () => passwordResetTokens,
  pushSubscriptions: () => pushSubscriptions,
  readinessSnapshots: () => readinessSnapshots,
  refreshTokens: () => refreshTokens,
  studentProfiles: () => studentProfiles,
  studyPlans: () => studyPlans,
  studySessions: () => studySessions,
  studyStreaks: () => studyStreaks,
  studyTasks: () => studyTasks,
  subjects: () => subjects,
  userSettings: () => userSettings,
  users: () => users
});
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  real,
  date,
  timestamp,
  jsonb,
  index,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  firebaseUid: text("firebase_uid").unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  emailVerified: boolean("email_verified").notNull().default(false),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var studentProfiles = pgTable("student_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  board: text("board").notNull().default("CBSE"),
  classLevel: text("class_level").notNull().default("12"),
  stream: text("stream").notNull().default("Science (PCM)"),
  schoolName: text("school_name").notNull().default(""),
  academicSession: text("academic_session").notNull().default("2026-27"),
  examYear: integer("exam_year").notNull().default(2027),
  dailyStudyHours: real("daily_study_hours").notNull().default(4),
  preferredStudyTime: text("preferred_study_time").notNull().default("Morning"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var boards = pgTable("boards", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  country: text("country").notNull().default("India"),
  isActive: boolean("is_active").notNull().default(true)
});
var examPresets = pgTable(
  "exam_presets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
    classLevel: text("class_level").notNull(),
    stream: text("stream").notNull().default("General"),
    academicSession: text("academic_session").notNull(),
    presetName: text("preset_name").notNull(),
    subjectsJson: jsonb("subjects_json").notNull().default([]),
    isVerified: boolean("is_verified").notNull().default(false),
    sourceUrl: text("source_url").default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("exam_presets_board_idx").on(table.boardId)]
);
var subjects = pgTable(
  "subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    subjectCode: text("subject_code").notNull().default(""),
    color: text("color").notNull().default("#635BFF"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("subjects_user_idx").on(table.userId)]
);
var examinations = pgTable(
  "examinations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    examDate: date("exam_date").notNull(),
    startTime: text("start_time").default("10:30"),
    endTime: text("end_time").default("13:30"),
    durationMinutes: integer("duration_minutes").notNull().default(180),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    venue: text("venue").notNull().default(""),
    status: text("status").notNull().default("upcoming"),
    notes: text("notes").notNull().default(""),
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("examinations_user_date_idx").on(table.userId, table.examDate),
    index("examinations_subject_idx").on(table.subjectId)
  ]
);
var importantDates = pgTable(
  "important_dates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("other"),
    eventDate: date("event_date").notNull(),
    eventTime: text("event_time").default(""),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    description: text("description").notNull().default(""),
    reminderEnabled: boolean("reminder_enabled").notNull().default(true),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("important_dates_user_date_idx").on(table.userId, table.eventDate)]
);
var chapters = pgTable(
  "chapters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    difficulty: text("difficulty").notNull().default("medium"),
    priority: text("priority").notNull().default("medium"),
    estimatedHours: real("estimated_hours").notNull().default(2),
    targetDate: date("target_date"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    status: text("status").notNull().default("not_started"),
    revisionCount: integer("revision_count").notNull().default(0),
    practiceDone: boolean("practice_done").notNull().default(false),
    notes: text("notes").notNull().default(""),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("chapters_user_subject_idx").on(table.userId, table.subjectId),
    index("chapters_status_idx").on(table.userId, table.status)
  ]
);
var studyPlans = pgTable(
  "study_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    planDate: date("plan_date").notNull(),
    totalPlannedMinutes: integer("total_planned_minutes").notNull().default(0),
    totalCompletedMinutes: integer("total_completed_minutes").notNull().default(0),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("study_plans_user_date_uidx").on(table.userId, table.planDate)]
);
var studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studyPlanId: uuid("study_plan_id").notNull().references(() => studyPlans.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id").references(() => chapters.id, { onDelete: "set null" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    taskType: text("task_type").notNull().default("study"),
    scheduledStart: timestamp("scheduled_start", { withTimezone: true }),
    durationMinutes: integer("duration_minutes").notNull().default(45),
    elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
    status: text("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("study_tasks_plan_idx").on(table.studyPlanId)]
);
var studySessions = pgTable(
  "study_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    chapterId: uuid("chapter_id").references(() => chapters.id, { onDelete: "set null" }),
    startTime: timestamp("start_time", { withTimezone: true }).notNull().defaultNow(),
    endTime: timestamp("end_time", { withTimezone: true }),
    durationMinutes: integer("duration_minutes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("study_sessions_user_time_idx").on(table.userId, table.startTime)]
);
var notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    type: text("type").notNull().default("reminder"),
    dedupKey: text("dedup_key"),
    isRead: boolean("is_read").notNull().default(false),
    dismissed: boolean("dismissed").notNull().default(false),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("notifications_user_read_idx").on(table.userId, table.isRead)]
);
var readinessSnapshots = pgTable(
  "readiness_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
    score: integer("score").notNull().default(0),
    calculatedAt: timestamp("calculated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("readiness_snapshots_user_idx").on(table.userId, table.subjectId)]
);
var studyStreaks = pgTable("study_streaks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastStudyDate: date("last_study_date"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("system"),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  reminderPreferences: jsonb("reminder_preferences").notNull().default({
    examReminders: true,
    importantDateReminders: true,
    chapterDeadlines: true,
    dailyStudyReminder: true,
    incompletePlanWarnings: true,
    reminderLeadDays: 3,
    dailyReminderTime: "08:00"
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("refresh_tokens_user_idx").on(table.userId)]
);
var emailVerificationTokens = pgTable("email_verification_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

// src/db/index.ts
var { Pool } = pg;
function isDatabaseConfigured() {
  return Boolean(process.env.SQL_HOST || process.env.DATABASE_URL || process.env.POSTGRES_URL);
}
var createPool = () => {
  if (!global._postgresPool) {
    if (process.env.SQL_HOST) {
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST,
        port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : void 0,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        max: 10,
        idleTimeoutMillis: 3e4,
        connectionTimeoutMillis: 15e3
      });
    } else {
      const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
      global._postgresPool = new Pool({
        connectionString,
        ssl: connectionString && !connectionString.includes("localhost") ? { rejectUnauthorized: false } : void 0,
        max: process.env.VERCEL ? 5 : 10,
        idleTimeoutMillis: 3e4,
        connectionTimeoutMillis: 15e3
      });
    }
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle PostgreSQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });
async function query(text2, params = []) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  try {
    return await pool.query(text2, params);
  } catch (error) {
    console.error("Database query failed:", error);
    throw new Error("A database error occurred. Please try again later.", { cause: error });
  }
}
async function withTransaction(fn) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackErr) {
      console.error("Transaction rollback failed:", rollbackErr);
    }
    console.error("Database transaction failed:", error);
    throw new Error("Transaction failed. Please try again later.", { cause: error });
  } finally {
    client.release();
  }
}

// src/server/repositories/userRepository.ts
function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.email_verified,
    timezone: row.timezone,
    createdAt: row.created_at.toISOString()
  };
}
var userRepository = {
  async findById(id) {
    const res = await query(
      `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  },
  async findByEmailWithHash(email) {
    const res = await query(
      `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
       FROM users WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    if (!res.rows[0]) return null;
    return { ...mapUser(res.rows[0]), passwordHash: res.rows[0].password_hash };
  },
  async createWithDefaults(params) {
    return withTransaction(async (client) => {
      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash, firebase_uid, email_verified, timezone)
         VALUES ($1, LOWER($2), $3, $4, $5, $6)
         RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
        [
          params.name,
          params.email,
          params.passwordHash,
          params.firebaseUid || null,
          Boolean(params.emailVerified),
          params.timezone || "Asia/Kolkata"
        ]
      );
      const user = userRes.rows[0];
      await client.query(
        `INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO study_streaks (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      return mapUser(user);
    });
  },
  async upsertFromFirebase(params) {
    return withTransaction(async (client) => {
      const existingByUid = await client.query(
        `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
         FROM users WHERE firebase_uid = $1`,
        [params.firebaseUid]
      );
      if (existingByUid.rows[0]) {
        return mapUser(existingByUid.rows[0]);
      }
      const existingByEmail = await client.query(
        `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
         FROM users WHERE LOWER(email) = LOWER($1)`,
        [params.email]
      );
      let user;
      if (existingByEmail.rows[0]) {
        const updated = await client.query(
          `UPDATE users SET firebase_uid = $1, email_verified = $2, updated_at = NOW()
           WHERE id = $3
           RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
          [params.firebaseUid, params.emailVerified, existingByEmail.rows[0].id]
        );
        user = updated.rows[0];
      } else {
        const inserted = await client.query(
          `INSERT INTO users (firebase_uid, name, email, email_verified)
           VALUES ($1, $2, LOWER($3), $4)
           ON CONFLICT (firebase_uid) DO UPDATE SET email = EXCLUDED.email, updated_at = NOW()
           RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
          [params.firebaseUid, params.name || params.email.split("@")[0], params.email, params.emailVerified]
        );
        user = inserted.rows[0];
      }
      await client.query(
        `INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO study_streaks (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      return mapUser(user);
    });
  },
  async updateUser(userId, params) {
    const res = await query(
      `UPDATE users
       SET name = COALESCE($2, name),
           timezone = COALESCE($3, timezone),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
      [userId, params.name ?? null, params.timezone ?? null]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  },
  async storeRefreshToken(userId, tokenHash, expiresAt) {
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
  },
  async findValidRefreshToken(tokenHash) {
    const res = await query(
      `SELECT id, user_id FROM refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
      [tokenHash]
    );
    return res.rows[0] ? { id: res.rows[0].id, userId: res.rows[0].user_id } : null;
  },
  async revokeRefreshToken(tokenHash) {
    await query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`, [tokenHash]);
  },
  async revokeAllUserRefreshTokens(userId) {
    await query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`, [
      userId
    ]);
  }
};

// src/server/middleware/auth.ts
var ACCESS_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
var REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || crypto.randomBytes(32).toString("hex");
var ACCESS_COOKIE_NAME = "bm_access_token";
var REFRESH_COOKIE_NAME = "bm_refresh_token";
function signAccessToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, type: "access" }, ACCESS_SECRET, {
    expiresIn: "2h"
  });
}
function signRefreshToken(userId) {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: userId, jti, type: "refresh" }, REFRESH_SECRET, {
    expiresIn: "14d"
  });
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1e3);
  return { token, tokenHash, expiresAt };
}
function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, REFRESH_SECRET);
    if (decoded.type !== "refresh" || !decoded.sub) return null;
    return decoded;
  } catch {
    return null;
  }
}
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function setAuthCookies(res, accessToken, refreshToken) {
  const isSecure = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL) || Boolean(process.env.APP_URL?.startsWith("https://"));
  const baseAttrs = isSecure ? "HttpOnly; Secure; SameSite=None; Partitioned; Path=/" : "HttpOnly; SameSite=Lax; Path=/";
  res.setHeader("Set-Cookie", [
    `${ACCESS_COOKIE_NAME}=${encodeURIComponent(accessToken)}; Max-Age=7200; ${baseAttrs}`,
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(refreshToken)}; Max-Age=1209600; ${baseAttrs}`
  ]);
}
function clearAuthCookies(res) {
  const isSecure = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL) || Boolean(process.env.APP_URL?.startsWith("https://"));
  const baseAttrs = isSecure ? "HttpOnly; Secure; SameSite=None; Partitioned; Path=/" : "HttpOnly; SameSite=Lax; Path=/";
  res.setHeader("Set-Cookie", [
    `${ACCESS_COOKIE_NAME}=; Max-Age=0; ${baseAttrs}`,
    `${REFRESH_COOKIE_NAME}=; Max-Age=0; ${baseAttrs}`
  ]);
}
function isOriginSafeForMutation(req) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase())) return true;
  if (req.headers["x-requested-with"] === "BoardMate") return true;
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "").toString().split(",")[0].trim();
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME] || null;
  const token = bearerToken || cookieToken;
  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please sign in." });
  }
  if (!bearerToken && cookieToken && !isOriginSafeForMutation(req)) {
    return res.status(403).json({ error: "Cross-origin request rejected." });
  }
  try {
    const decoded = jwt.verify(token, ACCESS_SECRET);
    if (decoded.type === "access" && decoded.sub) {
      const user = await userRepository.findById(decoded.sub);
      if (user) {
        req.authUser = user;
        return next();
      }
    }
  } catch {
  }
  if (bearerToken) {
    try {
      const firebaseDecoded = await verifyFirebaseIdToken(bearerToken);
      const email = firebaseDecoded.email || `${firebaseDecoded.uid}@users.boardmate.app`;
      const name = firebaseDecoded.name || email.split("@")[0];
      const user = await userRepository.upsertFromFirebase({
        firebaseUid: firebaseDecoded.uid,
        email,
        name,
        emailVerified: Boolean(firebaseDecoded.email_verified)
      });
      req.authUser = user;
      return next();
    } catch {
      return res.status(401).json({ error: "Session expired or invalid token. Please sign in again." });
    }
  }
  return res.status(401).json({ error: "Session expired or invalid token. Please sign in again." });
};
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isValidUuid(id) {
  return Boolean(id && UUID_REGEX.test(id));
}

// src/lib/plannerEngine.ts
var READINESS_DISCLAIMER = "Readiness score is a preparation estimate derived from chapter completion (45%), target adherence (20%), revision count (20%), and practice completion (15%). It is not a prediction of final board examination marks.";
function toDateOnly(iso) {
  if (iso instanceof Date) {
    return new Date(Date.UTC(iso.getUTCFullYear(), iso.getUTCMonth(), iso.getUTCDate()));
  }
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}
function getTodayIso(now = /* @__PURE__ */ new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function diffDays(fromIso, toIso) {
  const a = toDateOnly(fromIso).getTime();
  const b = toDateOnly(toIso).getTime();
  return Math.round((b - a) / (1e3 * 60 * 60 * 24));
}
function calculateSubjectReadiness(subject, subjectChapters, subjectExams, todayIso = getTodayIso()) {
  const totalChapters = subjectChapters.length;
  const completedChapters = subjectChapters.filter((c) => c.status === "completed").length;
  const inProgressChapters = subjectChapters.filter((c) => c.status === "in_progress").length;
  const pendingChapters = totalChapters - completedChapters;
  const overdueChaptersList = subjectChapters.filter(
    (c) => c.status !== "completed" && c.targetDate && diffDays(todayIso, c.targetDate) < 0
  );
  const overdueChapters = overdueChaptersList.length;
  const progressPercent = totalChapters > 0 ? Math.round(completedChapters / totalChapters * 100) : 0;
  const chapterCompletion = totalChapters > 0 ? Math.round((completedChapters + inProgressChapters * 0.35) / totalChapters * 45) : 0;
  const chaptersWithTargets = subjectChapters.filter((c) => Boolean(c.targetDate));
  let targetAdherence = 0;
  if (totalChapters > 0) {
    if (chaptersWithTargets.length === 0) {
      targetAdherence = Math.round(completedChapters / totalChapters * 20);
    } else {
      const onTrackCount = chaptersWithTargets.filter((c) => {
        if (c.status === "completed") {
          if (!c.completedAt || !c.targetDate) return true;
          return diffDays(c.completedAt.slice(0, 10), c.targetDate) >= 0;
        }
        return c.targetDate ? diffDays(todayIso, c.targetDate) >= 0 : true;
      }).length;
      targetAdherence = Math.round(onTrackCount / chaptersWithTargets.length * 20);
    }
  }
  const revisedScore = totalChapters > 0 ? subjectChapters.reduce((sum, c) => sum + Math.min(c.revisionCount || 0, 2) / 2, 0) / totalChapters : 0;
  const revisionCompletion = Math.round(revisedScore * 20);
  const practicedCount = subjectChapters.filter((c) => c.practiceDone).length;
  const practiceCompletion = totalChapters > 0 ? Math.round(practicedCount / totalChapters * 15) : 0;
  const readinessScore = Math.min(
    100,
    Math.max(0, chapterCompletion + targetAdherence + revisionCompletion + practiceCompletion)
  );
  const upcomingExams = subjectExams.filter((e) => e.status === "upcoming" && diffDays(todayIso, e.examDate) >= 0).sort((a, b) => a.examDate.localeCompare(b.examDate));
  const nextExam = upcomingExams[0] || null;
  const daysUntilExam = nextExam ? diffDays(todayIso, nextExam.examDate) : null;
  let suggestedNextAction = "Add syllabus chapters to begin tracking readiness.";
  if (totalChapters > 0) {
    if (overdueChaptersList.length > 0) {
      const firstOverdue = [...overdueChaptersList].sort(
        (a, b) => (a.targetDate || "").localeCompare(b.targetDate || "")
      )[0];
      suggestedNextAction = `Complete overdue chapter "${firstOverdue.title}" first.`;
    } else if (pendingChapters > 0) {
      const priorityRank = { high: 3, medium: 2, low: 1 };
      const nextChapter = [...subjectChapters].filter((c) => c.status !== "completed").sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority] || a.position - b.position)[0];
      suggestedNextAction = `Focus on "${nextChapter.title}" (${nextChapter.estimatedHours}h estimated).`;
    } else {
      const needsRevision = subjectChapters.find((c) => (c.revisionCount || 0) === 0);
      const needsPractice = subjectChapters.find((c) => !c.practiceDone);
      if (needsRevision) {
        suggestedNextAction = `Run a timed revision session for "${needsRevision.title}".`;
      } else if (needsPractice) {
        suggestedNextAction = `Solve past-year practice questions for "${needsPractice.title}".`;
      } else {
        suggestedNextAction = "All chapters revised and practiced\u2014take a full timed sample paper.";
      }
    }
  }
  return {
    subjectId: subject.id,
    subjectName: subject.name,
    subjectCode: subject.subjectCode,
    color: subject.color,
    totalChapters,
    completedChapters,
    inProgressChapters,
    pendingChapters,
    overdueChapters,
    progressPercent,
    readinessScore,
    breakdown: {
      chapterCompletion,
      targetAdherence,
      revisionCompletion,
      practiceCompletion
    },
    nextExamDate: nextExam ? nextExam.examDate : null,
    daysUntilExam,
    suggestedNextAction
  };
}
function generateSmartWarnings(params) {
  const { exams, subjects: subjects2, chapters: chapters2, dailyStudyHours } = params;
  const todayIso = params.todayIso || getTodayIso();
  const warnings = [];
  const subjectMap = new Map(subjects2.map((s) => [s.id, s]));
  const upcomingExams = exams.filter((e) => e.status === "upcoming" && diffDays(todayIso, e.examDate) >= 0).sort((a, b) => a.examDate.localeCompare(b.examDate));
  for (let i = 0; i < upcomingExams.length - 1; i++) {
    const a = upcomingExams[i];
    const b = upcomingExams[i + 1];
    const gap = diffDays(a.examDate, b.examDate);
    if (gap <= 1) {
      warnings.push({
        id: `close-exams-${a.id}-${b.id}`,
        severity: gap === 0 ? "danger" : "warning",
        category: "close_exams",
        title: gap === 0 ? "Multiple exams on the same day" : "Back-to-back examinations detected",
        message: gap === 0 ? `${a.title} and ${b.title} are both scheduled on ${a.examDate}. Finish revision for both early.` : `${a.title} (${a.examDate}) and ${b.title} (${b.examDate}) have no gap day between them. Front-load revision for ${b.title}.`,
        actionLabel: "View Exam Schedule",
        actionRoute: "/exams"
      });
    }
  }
  const overdueChapters = chapters2.filter(
    (c) => c.status !== "completed" && c.targetDate && diffDays(todayIso, c.targetDate) < 0
  );
  if (overdueChapters.length > 0) {
    warnings.push({
      id: "overdue-chapters-summary",
      severity: overdueChapters.length >= 3 ? "danger" : "warning",
      category: "overdue_chapters",
      title: `${overdueChapters.length} chapter ${overdueChapters.length === 1 ? "target is" : "targets are"} overdue`,
      message: `Missed target dates include ${overdueChapters.slice(0, 2).map((c) => `"${c.title}"`).join(", ")}${overdueChapters.length > 2 ? ` and ${overdueChapters.length - 2} more` : ""}.`,
      actionLabel: "Review Timeline",
      actionRoute: "/timeline"
    });
  }
  for (const exam of upcomingExams) {
    const daysLeft = diffDays(todayIso, exam.examDate);
    if (daysLeft <= 14 && exam.subjectId) {
      const pending = chapters2.filter(
        (c) => c.subjectId === exam.subjectId && c.status !== "completed"
      );
      if (pending.length > 0) {
        const subjName = subjectMap.get(exam.subjectId)?.name || exam.title;
        warnings.push({
          id: `pending-before-${exam.id}`,
          severity: daysLeft <= 5 ? "danger" : "warning",
          category: "pending_before_exam",
          title: `${pending.length} pending ${pending.length === 1 ? "chapter" : "chapters"} before ${subjName}`,
          message: `${exam.title} is in ${daysLeft === 0 ? "less than a day" : `${daysLeft} days`} with ${pending.length} unfinished chapter(s). Prioritize high-weightage topics immediately.`,
          actionLabel: "Open Chapters",
          actionRoute: "/chapters",
          subjectId: exam.subjectId
        });
      }
    }
  }
  const pendingChaptersAll = chapters2.filter((c) => c.status !== "completed");
  const totalRemainingHours = pendingChaptersAll.reduce(
    (sum, c) => sum + (c.status === "in_progress" ? c.estimatedHours * 0.5 : c.estimatedHours),
    0
  );
  const totalNeededHours = Number((totalRemainingHours * 1.2).toFixed(1));
  if (upcomingExams.length > 0 && totalNeededHours > 0) {
    const lastExam = upcomingExams[upcomingExams.length - 1];
    const firstExam = upcomingExams[0];
    const daysToFirst = Math.max(1, diffDays(todayIso, firstExam.examDate));
    const daysToLast = Math.max(1, diffDays(todayIso, lastExam.examDate));
    const capacityToLast = Number((daysToLast * Math.max(1, dailyStudyHours)).toFixed(1));
    const requiredPerDay = Number((totalNeededHours / daysToLast).toFixed(1));
    if (totalNeededHours > capacityToLast) {
      warnings.push({
        id: "insufficient-prep-time",
        severity: "danger",
        category: "insufficient_time",
        title: "Insufficient preparation time at current pace",
        message: `Estimated remaining syllabus + revision needs ~${totalNeededHours}h across ${daysToLast} days (${requiredPerDay}h/day), exceeding your ${dailyStudyHours}h/day budget. Increase daily hours or focus on high-priority chapters.`,
        actionLabel: "Adjust Daily Hours",
        actionRoute: "/settings"
      });
    } else if (requiredPerDay > dailyStudyHours * 0.85 && daysToFirst <= 30) {
      warnings.push({
        id: "heavy-daily-workload",
        severity: "warning",
        category: "excessive_workload",
        title: "Tight daily study capacity",
        message: `You need ~${requiredPerDay}h/day out of your ${dailyStudyHours}h/day schedule to finish all pending chapters with revision buffer.`,
        actionLabel: "View Study Plan",
        actionRoute: "/study-plan"
      });
    }
  }
  return warnings;
}
function generateDailyStudyPlanDraft(params) {
  const { exams, subjects: subjects2, chapters: chapters2, dailyStudyHours } = params;
  const todayIso = params.todayIso || getTodayIso();
  const dailyBudgetMinutes = Math.min(600, Math.max(45, Math.round((dailyStudyHours || 4) * 60)));
  const subjectMap = new Map(subjects2.map((s) => [s.id, s]));
  const subjectDaysRemaining = /* @__PURE__ */ new Map();
  for (const exam of exams) {
    if (exam.status !== "upcoming" || !exam.subjectId) continue;
    const days = diffDays(todayIso, exam.examDate);
    if (days >= 0) {
      const existing = subjectDaysRemaining.get(exam.subjectId);
      if (existing === void 0 || days < existing) {
        subjectDaysRemaining.set(exam.subjectId, days);
      }
    }
  }
  const pendingChapters = chapters2.filter((c) => c.status !== "completed");
  const completedChapters = chapters2.filter((c) => c.status === "completed");
  const priorityWeight = { high: 35, medium: 20, low: 10 };
  const difficultyWeight = { hard: 22, medium: 14, easy: 8 };
  const rankedPending = pendingChapters.map((chapter) => {
    const daysUntilExam = subjectDaysRemaining.get(chapter.subjectId) ?? 60;
    const examProximityScore = Math.max(0, 60 - Math.min(60, daysUntilExam)) * 1.3;
    const targetDays = chapter.targetDate ? diffDays(todayIso, chapter.targetDate) : 30;
    const overdueBonus = targetDays < 0 ? 55 + Math.min(30, Math.abs(targetDays) * 3) : targetDays <= 3 ? 30 : 0;
    const inProgressBonus = chapter.status === "in_progress" ? 18 : 0;
    const score = (priorityWeight[chapter.priority] || 15) + (difficultyWeight[chapter.difficulty] || 12) + examProximityScore + overdueBonus + inProgressBonus;
    return { chapter, score, daysUntilExam, isOverdue: targetDays < 0 };
  }).sort((a, b) => b.score - a.score);
  const revisionCandidates = completedChapters.map((chapter) => {
    const daysUntilExam = subjectDaysRemaining.get(chapter.subjectId) ?? 60;
    const revisionNeed = (3 - Math.min(3, chapter.revisionCount || 0)) * 20;
    const practiceBonus = chapter.practiceDone ? 0 : 15;
    const urgency = Math.max(0, 45 - Math.min(45, daysUntilExam));
    return { chapter, score: revisionNeed + practiceBonus + urgency };
  }).sort((a, b) => b.score - a.score);
  const hasRevisionNeed = revisionCandidates.length > 0;
  const revisionBudget = pendingChapters.length === 0 ? dailyBudgetMinutes : hasRevisionNeed ? Math.min(90, Math.max(30, Math.round(dailyBudgetMinutes * 0.22))) : 0;
  const studyBudget = dailyBudgetMinutes - revisionBudget;
  const drafts = [];
  let allocatedStudy = 0;
  const subjectBuckets = /* @__PURE__ */ new Map();
  for (const item of rankedPending) {
    const arr = subjectBuckets.get(item.chapter.subjectId) || [];
    arr.push(item);
    subjectBuckets.set(item.chapter.subjectId, arr);
  }
  const orderedSubjectIds = Array.from(subjectBuckets.keys()).sort((a, b) => {
    const topA = subjectBuckets.get(a)?.[0]?.score ?? 0;
    const topB = subjectBuckets.get(b)?.[0]?.score ?? 0;
    return topB - topA;
  });
  const subjectCursors = /* @__PURE__ */ new Map();
  let safetyCounter = 0;
  while (allocatedStudy + 30 <= studyBudget && orderedSubjectIds.length > 0 && safetyCounter < 20) {
    let addedInPass = false;
    for (const subjId of orderedSubjectIds) {
      if (allocatedStudy + 30 > studyBudget) break;
      const list = subjectBuckets.get(subjId) || [];
      const idx = subjectCursors.get(subjId) || 0;
      if (idx >= list.length) continue;
      const entry = list[idx];
      subjectCursors.set(subjId, idx + 1);
      const subj = subjectMap.get(subjId);
      if (!subj) continue;
      const desiredMinutes = Math.min(
        90,
        Math.max(45, Math.round((entry.chapter.estimatedHours || 1.5) * 30))
      );
      const remaining = studyBudget - allocatedStudy;
      const chunk = Math.min(desiredMinutes, remaining);
      const blockMinutes = Math.max(30, Math.round(chunk / 15) * 15);
      if (allocatedStudy + blockMinutes > studyBudget + 15) continue;
      drafts.push({
        chapterId: entry.chapter.id,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectColor: subj.color,
        title: entry.isOverdue ? `${entry.chapter.title} (Overdue Priority)` : entry.chapter.title,
        description: entry.isOverdue ? `Overdue target date (${entry.chapter.targetDate}). Focus on core concepts and NCERT/board examples.` : `${entry.chapter.difficulty.charAt(0).toUpperCase() + entry.chapter.difficulty.slice(1)} difficulty \xB7 ${entry.chapter.priority} priority chapter.`,
        taskType: "study",
        durationMinutes: blockMinutes
      });
      allocatedStudy += blockMinutes;
      addedInPass = true;
    }
    if (!addedInPass) break;
    safetyCounter++;
  }
  let allocatedRevision = 0;
  for (const rev of revisionCandidates) {
    if (allocatedRevision + 30 > revisionBudget && allocatedStudy + allocatedRevision + 30 > dailyBudgetMinutes) {
      break;
    }
    const subj = subjectMap.get(rev.chapter.subjectId);
    if (!subj) continue;
    const remainingTotal = dailyBudgetMinutes - (allocatedStudy + allocatedRevision);
    if (remainingTotal < 30) break;
    const block = Math.min(60, Math.max(30, Math.round(Math.min(45, remainingTotal) / 15) * 15));
    const isPractice = !rev.chapter.practiceDone && (rev.chapter.revisionCount || 0) >= 1;
    drafts.push({
      chapterId: rev.chapter.id,
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColor: subj.color,
      title: isPractice ? `${rev.chapter.title} practice` : `${rev.chapter.title} revision`,
      description: isPractice ? "Timed previous-year board questions and numerical problem solving." : "Active recall revision of formulas, derivations, and key definitions.",
      taskType: isPractice ? "practice" : "revision",
      durationMinutes: block
    });
    allocatedRevision += block;
    if (allocatedRevision >= revisionBudget && pendingChapters.length > 0) break;
  }
  const subjectOrder = /* @__PURE__ */ new Map();
  drafts.forEach((d) => {
    const key = d.subjectId || "general";
    if (!subjectOrder.has(key)) subjectOrder.set(key, subjectOrder.size);
  });
  drafts.sort((a, b) => {
    const oA = subjectOrder.get(a.subjectId || "general") ?? 99;
    const oB = subjectOrder.get(b.subjectId || "general") ?? 99;
    return oA - oB;
  });
  const totalPlannedMinutes = drafts.reduce((sum, t) => sum + t.durationMinutes, 0);
  return { tasks: drafts, totalPlannedMinutes };
}
function computeStreakFromDates(completedDatesIso, todayIso = getTodayIso()) {
  const uniqueDates = Array.from(new Set(completedDatesIso.map((d) => d.slice(0, 10)))).sort();
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastStudyDate: null };
  }
  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const gap = diffDays(uniqueDates[i - 1], uniqueDates[i]);
    if (gap === 1) {
      running++;
      if (running > longest) longest = running;
    } else if (gap > 1) {
      running = 1;
    }
  }
  const lastDate = uniqueDates[uniqueDates.length - 1];
  const daysSinceLast = diffDays(lastDate, todayIso);
  let currentStreak = 0;
  if (daysSinceLast <= 1) {
    currentStreak = 1;
    for (let i = uniqueDates.length - 2; i >= 0; i--) {
      if (diffDays(uniqueDates[i], uniqueDates[i + 1]) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }
  return { currentStreak, longestStreak: Math.max(longest, currentStreak), lastStudyDate: lastDate };
}

// src/server/repositories/chapterRepository.ts
function mapChapter(row) {
  return {
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    priority: row.priority,
    estimatedHours: Number(row.estimated_hours),
    targetDate: row.target_date || null,
    completedAt: row.completed_at ? row.completed_at.toISOString() : null,
    status: row.status,
    revisionCount: row.revision_count,
    practiceDone: row.practice_done,
    notes: row.notes,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}
var SELECT_CHAPTER_COLS = `
  id, user_id, subject_id, title, description, difficulty, priority, estimated_hours,
  TO_CHAR(target_date, 'YYYY-MM-DD') AS target_date, completed_at, status,
  revision_count, practice_done, notes, position, created_at, updated_at
`;
var chapterRepository = {
  async findAllByUser(userId) {
    const res = await query(
      `SELECT ${SELECT_CHAPTER_COLS}
       FROM chapters
       WHERE user_id = $1
       ORDER BY subject_id ASC, position ASC, created_at ASC`,
      [userId]
    );
    return res.rows.map(mapChapter);
  },
  async findBySubject(userId, subjectId) {
    const res = await query(
      `SELECT ${SELECT_CHAPTER_COLS}
       FROM chapters
       WHERE user_id = $1 AND subject_id = $2
       ORDER BY position ASC, created_at ASC`,
      [userId, subjectId]
    );
    return res.rows.map(mapChapter);
  },
  async create(userId, subjectId, data) {
    let pos = data.position;
    if (pos === void 0) {
      const maxRes = await query(
        `SELECT COALESCE(MAX(position), -1) AS max_pos FROM chapters WHERE user_id = $1 AND subject_id = $2`,
        [userId, subjectId]
      );
      pos = Number(maxRes.rows[0]?.max_pos ?? -1) + 1;
    }
    const completedAt = data.status === "completed" ? /* @__PURE__ */ new Date() : null;
    const res = await query(
      `INSERT INTO chapters (
         user_id, subject_id, title, description, difficulty, priority, estimated_hours,
         target_date, completed_at, status, revision_count, practice_done, notes, position
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9, $10, $11, $12, $13, $14)
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [
        userId,
        subjectId,
        data.title,
        data.description || "",
        data.difficulty,
        data.priority,
        data.estimatedHours,
        data.targetDate || null,
        completedAt,
        data.status,
        data.revisionCount || 0,
        Boolean(data.practiceDone),
        data.notes || "",
        pos
      ]
    );
    return mapChapter(res.rows[0]);
  },
  async update(userId, chapterId, data) {
    const res = await query(
      `UPDATE chapters
       SET title = $3,
           description = $4,
           difficulty = $5,
           priority = $6,
           estimated_hours = $7,
           target_date = $8::date,
           status = $9,
           completed_at = CASE
             WHEN $9 = 'completed' AND completed_at IS NULL THEN NOW()
             WHEN $9 <> 'completed' THEN NULL
             ELSE completed_at
           END,
           revision_count = COALESCE($10, revision_count),
           practice_done = COALESCE($11, practice_done),
           notes = $12,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [
        chapterId,
        userId,
        data.title,
        data.description || "",
        data.difficulty,
        data.priority,
        data.estimatedHours,
        data.targetDate || null,
        data.status,
        data.revisionCount ?? null,
        data.practiceDone ?? null,
        data.notes || ""
      ]
    );
    return res.rows[0] ? mapChapter(res.rows[0]) : null;
  },
  async toggleComplete(userId, chapterId, status) {
    const res = await query(
      `UPDATE chapters
       SET status = $3,
           completed_at = CASE WHEN $3 = 'completed' THEN NOW() ELSE NULL END,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [chapterId, userId, status]
    );
    return res.rows[0] ? mapChapter(res.rows[0]) : null;
  },
  async reorder(userId, subjectId, chapterIds) {
    await withTransaction(async (client) => {
      for (let i = 0; i < chapterIds.length; i++) {
        await client.query(
          `UPDATE chapters SET position = $1, updated_at = NOW()
           WHERE id = $2 AND user_id = $3 AND subject_id = $4`,
          [i, chapterIds[i], userId, subjectId]
        );
      }
    });
  },
  async remove(userId, chapterId) {
    const res = await query(`DELETE FROM chapters WHERE id = $1 AND user_id = $2`, [
      chapterId,
      userId
    ]);
    return (res.rowCount || 0) > 0;
  }
};

// src/server/repositories/examRepository.ts
function mapExam(row) {
  return {
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id,
    subjectName: row.subject_name || void 0,
    subjectCode: row.subject_code || void 0,
    subjectColor: row.subject_color || void 0,
    title: row.title,
    examDate: row.exam_date,
    startTime: row.start_time || null,
    endTime: row.end_time || null,
    durationMinutes: row.duration_minutes,
    timezone: row.timezone,
    venue: row.venue,
    status: row.status,
    notes: row.notes,
    isSample: row.is_sample,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}
var SELECT_EXAM_COLS = `
  e.id, e.user_id, e.subject_id,
  s.name AS subject_name, s.subject_code, s.color AS subject_color,
  e.title, TO_CHAR(e.exam_date, 'YYYY-MM-DD') AS exam_date,
  e.start_time, e.end_time, e.duration_minutes, e.timezone,
  e.venue, e.status, e.notes, e.is_sample, e.created_at, e.updated_at
`;
var examRepository = {
  async findAllByUser(userId) {
    const res = await query(
      `SELECT ${SELECT_EXAM_COLS}
       FROM examinations e
       LEFT JOIN subjects s ON s.id = e.subject_id AND s.user_id = e.user_id
       WHERE e.user_id = $1
       ORDER BY e.exam_date ASC, e.start_time ASC NULLS LAST`,
      [userId]
    );
    return res.rows.map(mapExam);
  },
  async findById(userId, examId) {
    const res = await query(
      `SELECT ${SELECT_EXAM_COLS}
       FROM examinations e
       LEFT JOIN subjects s ON s.id = e.subject_id AND s.user_id = e.user_id
       WHERE e.id = $1 AND e.user_id = $2`,
      [examId, userId]
    );
    return res.rows[0] ? mapExam(res.rows[0]) : null;
  },
  async create(userId, data) {
    const inserted = await query(
      `INSERT INTO examinations (
         user_id, subject_id, title, exam_date, start_time, end_time,
         duration_minutes, timezone, venue, status, notes, is_sample
       )
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id`,
      [
        userId,
        data.subjectId || null,
        data.title,
        data.examDate,
        data.startTime || null,
        data.endTime || null,
        data.durationMinutes,
        data.timezone || "Asia/Kolkata",
        data.venue || "",
        data.status || "upcoming",
        data.notes || "",
        Boolean(data.isSample)
      ]
    );
    const exam = await this.findById(userId, inserted.rows[0].id);
    return exam;
  },
  async update(userId, examId, data) {
    const res = await query(
      `UPDATE examinations
       SET subject_id = $3, title = $4, exam_date = $5::date, start_time = $6,
           end_time = $7, duration_minutes = $8, timezone = $9, venue = $10,
           status = $11, notes = $12, is_sample = $13, updated_at = NOW()
       WHERE id = $1 AND user_id = $2`,
      [
        examId,
        userId,
        data.subjectId || null,
        data.title,
        data.examDate,
        data.startTime || null,
        data.endTime || null,
        data.durationMinutes,
        data.timezone || "Asia/Kolkata",
        data.venue || "",
        data.status || "upcoming",
        data.notes || "",
        Boolean(data.isSample)
      ]
    );
    if ((res.rowCount || 0) === 0) return null;
    return this.findById(userId, examId);
  },
  async duplicate(userId, examId) {
    const existing = await this.findById(userId, examId);
    if (!existing) return null;
    return this.create(userId, {
      subjectId: existing.subjectId,
      title: `${existing.title} (Copy)`,
      examDate: existing.examDate,
      startTime: existing.startTime,
      endTime: existing.endTime,
      durationMinutes: existing.durationMinutes,
      timezone: existing.timezone,
      venue: existing.venue,
      status: "upcoming",
      notes: existing.notes,
      isSample: existing.isSample
    });
  },
  async remove(userId, examId) {
    const res = await query(`DELETE FROM examinations WHERE id = $1 AND user_id = $2`, [
      examId,
      userId
    ]);
    return (res.rowCount || 0) > 0;
  }
};

// src/server/repositories/profileRepository.ts
var DEFAULT_REMINDERS = {
  examReminders: true,
  importantDateReminders: true,
  chapterDeadlines: true,
  dailyStudyReminder: true,
  incompletePlanWarnings: true,
  reminderLeadDays: 3,
  dailyReminderTime: "08:00"
};
function mapProfile(row) {
  return {
    id: row.id,
    userId: row.user_id,
    board: row.board,
    classLevel: row.class_level,
    stream: row.stream,
    schoolName: row.school_name,
    academicSession: row.academic_session,
    examYear: row.exam_year,
    dailyStudyHours: Number(row.daily_study_hours),
    preferredStudyTime: row.preferred_study_time,
    onboardingCompleted: row.onboarding_completed
  };
}
var profileRepository = {
  async getProfile(userId) {
    const res = await query(
      `SELECT id, user_id, board, class_level, stream, school_name, academic_session,
              exam_year, daily_study_hours, preferred_study_time, onboarding_completed
       FROM student_profiles WHERE user_id = $1`,
      [userId]
    );
    if (res.rows[0]) return mapProfile(res.rows[0]);
    const created = await query(
      `INSERT INTO student_profiles (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id, user_id, board, class_level, stream, school_name, academic_session,
                 exam_year, daily_study_hours, preferred_study_time, onboarding_completed`,
      [userId]
    );
    return mapProfile(created.rows[0]);
  },
  async upsertProfile(userId, data) {
    const res = await query(
      `INSERT INTO student_profiles (
         user_id, board, class_level, stream, school_name, academic_session,
         exam_year, daily_study_hours, preferred_study_time, onboarding_completed, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         board = EXCLUDED.board,
         class_level = EXCLUDED.class_level,
         stream = EXCLUDED.stream,
         school_name = EXCLUDED.school_name,
         academic_session = EXCLUDED.academic_session,
         exam_year = EXCLUDED.exam_year,
         daily_study_hours = EXCLUDED.daily_study_hours,
         preferred_study_time = EXCLUDED.preferred_study_time,
         onboarding_completed = EXCLUDED.onboarding_completed,
         updated_at = NOW()
       RETURNING id, user_id, board, class_level, stream, school_name, academic_session,
                 exam_year, daily_study_hours, preferred_study_time, onboarding_completed`,
      [
        userId,
        data.board,
        data.classLevel,
        data.stream,
        data.schoolName,
        data.academicSession,
        data.examYear,
        data.dailyStudyHours,
        data.preferredStudyTime,
        data.onboardingCompleted
      ]
    );
    return mapProfile(res.rows[0]);
  },
  async getSettings(userId) {
    const res = await query(
      `SELECT theme, notifications_enabled, reminder_preferences, updated_at
       FROM user_settings WHERE user_id = $1`,
      [userId]
    );
    if (res.rows[0]) {
      return {
        theme: res.rows[0].theme,
        notificationsEnabled: res.rows[0].notifications_enabled,
        reminderPreferences: { ...DEFAULT_REMINDERS, ...res.rows[0].reminder_preferences || {} },
        updatedAt: res.rows[0].updated_at.toISOString()
      };
    }
    return {
      theme: "system",
      notificationsEnabled: true,
      reminderPreferences: DEFAULT_REMINDERS
    };
  },
  async updateSettings(userId, data) {
    const current = await this.getSettings(userId);
    const nextTheme = data.theme ?? current.theme;
    const nextEnabled = data.notificationsEnabled ?? current.notificationsEnabled;
    const nextPrefs = data.reminderPreferences ? { ...current.reminderPreferences, ...data.reminderPreferences } : current.reminderPreferences;
    const res = await query(
      `INSERT INTO user_settings (user_id, theme, notifications_enabled, reminder_preferences, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         theme = EXCLUDED.theme,
         notifications_enabled = EXCLUDED.notifications_enabled,
         reminder_preferences = EXCLUDED.reminder_preferences,
         updated_at = NOW()
       RETURNING theme, notifications_enabled, reminder_preferences, updated_at`,
      [userId, nextTheme, nextEnabled, JSON.stringify(nextPrefs)]
    );
    return {
      theme: res.rows[0].theme,
      notificationsEnabled: res.rows[0].notifications_enabled,
      reminderPreferences: { ...DEFAULT_REMINDERS, ...res.rows[0].reminder_preferences || {} },
      updatedAt: res.rows[0].updated_at.toISOString()
    };
  }
};

// src/server/repositories/studyPlanRepository.ts
function mapTask(row) {
  return {
    id: row.id,
    studyPlanId: row.study_plan_id,
    chapterId: row.chapter_id,
    subjectId: row.subject_id,
    subjectName: row.subject_name || void 0,
    subjectColor: row.subject_color || void 0,
    title: row.title,
    description: row.description,
    taskType: row.task_type,
    scheduledStart: row.scheduled_start ? row.scheduled_start.toISOString() : null,
    durationMinutes: row.duration_minutes,
    elapsedSeconds: row.elapsed_seconds,
    status: row.status,
    completedAt: row.completed_at ? row.completed_at.toISOString() : null,
    createdAt: row.created_at.toISOString()
  };
}
var studyPlanRepository = {
  async getPlanForDate(userId, planDate) {
    const planRes = await query(
      `SELECT id, TO_CHAR(plan_date, 'YYYY-MM-DD') AS plan_date,
              total_planned_minutes, total_completed_minutes, generated_at, updated_at
       FROM study_plans
       WHERE user_id = $1 AND plan_date = $2::date`,
      [userId, planDate]
    );
    const plan = planRes.rows[0];
    if (!plan) return null;
    const tasksRes = await query(
      `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
              s.name AS subject_name, s.color AS subject_color,
              t.title, t.description, t.task_type, t.scheduled_start,
              t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
       FROM study_tasks t
       LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
       WHERE t.study_plan_id = $1 AND t.user_id = $2
       ORDER BY t.created_at ASC`,
      [plan.id, userId]
    );
    return {
      id: plan.id,
      planDate: plan.plan_date,
      totalPlannedMinutes: plan.total_planned_minutes,
      totalCompletedMinutes: plan.total_completed_minutes,
      generatedAt: plan.generated_at.toISOString(),
      updatedAt: plan.updated_at.toISOString(),
      tasks: tasksRes.rows.map(mapTask)
    };
  },
  async saveGeneratedPlan(userId, planDate, drafts, preserveCompleted = true) {
    await withTransaction(async (client) => {
      const planRes = await client.query(
        `INSERT INTO study_plans (user_id, plan_date, total_planned_minutes, total_completed_minutes)
         VALUES ($1, $2::date, 0, 0)
         ON CONFLICT (user_id, plan_date) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [userId, planDate]
      );
      const planId = planRes.rows[0].id;
      if (preserveCompleted) {
        await client.query(
          `DELETE FROM study_tasks
           WHERE study_plan_id = $1 AND user_id = $2 AND status <> 'completed'`,
          [planId, userId]
        );
      } else {
        await client.query(`DELETE FROM study_tasks WHERE study_plan_id = $1 AND user_id = $2`, [
          planId,
          userId
        ]);
      }
      for (const draft of drafts) {
        await client.query(
          `INSERT INTO study_tasks (
             study_plan_id, user_id, chapter_id, subject_id, title, description, task_type, duration_minutes, status
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')`,
          [
            planId,
            userId,
            draft.chapterId,
            draft.subjectId,
            draft.title,
            draft.description,
            draft.taskType,
            draft.durationMinutes
          ]
        );
      }
      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             total_completed_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status = 'completed'), 0),
             generated_at = NOW(),
             updated_at = NOW()
         WHERE id = $1`,
        [planId]
      );
    });
    const plan = await this.getPlanForDate(userId, planDate);
    return plan;
  },
  async addCustomTask(userId, planDate, data) {
    await withTransaction(async (client) => {
      const planRes = await client.query(
        `INSERT INTO study_plans (user_id, plan_date, total_planned_minutes, total_completed_minutes)
         VALUES ($1, $2::date, 0, 0)
         ON CONFLICT (user_id, plan_date) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [userId, planDate]
      );
      const planId = planRes.rows[0].id;
      await client.query(
        `INSERT INTO study_tasks (
           study_plan_id, user_id, chapter_id, subject_id, title, description, task_type, duration_minutes, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')`,
        [
          planId,
          userId,
          data.chapterId || null,
          data.subjectId || null,
          data.title,
          data.description || "",
          data.taskType || "custom",
          data.durationMinutes
        ]
      );
      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             updated_at = NOW()
         WHERE id = $1`,
        [planId]
      );
    });
    const plan = await this.getPlanForDate(userId, planDate);
    return plan;
  },
  async updateTask(userId, taskId, data) {
    return withTransaction(async (client) => {
      const existing = await client.query(
        `SELECT id, study_plan_id, subject_id, chapter_id, duration_minutes, status, task_type
         FROM study_tasks WHERE id = $1 AND user_id = $2`,
        [taskId, userId]
      );
      if (!existing.rows[0]) return null;
      const prev = existing.rows[0];
      const nextStatus = data.status ?? prev.status;
      await client.query(
        `UPDATE study_tasks
         SET title = COALESCE($3, title),
             description = COALESCE($4, description),
             duration_minutes = COALESCE($5, duration_minutes),
             elapsed_seconds = COALESCE($6, elapsed_seconds),
             status = $7,
             completed_at = CASE
               WHEN $7 = 'completed' AND completed_at IS NULL THEN NOW()
               WHEN $7 <> 'completed' THEN NULL
               ELSE completed_at
             END
         WHERE id = $1 AND user_id = $2`,
        [
          taskId,
          userId,
          data.title ?? null,
          data.description ?? null,
          data.durationMinutes ?? null,
          data.elapsedSeconds ?? null,
          nextStatus
        ]
      );
      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             total_completed_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status = 'completed'), 0),
             updated_at = NOW()
         WHERE id = $1`,
        [prev.study_plan_id]
      );
      if (nextStatus === "completed" && prev.status !== "completed") {
        const mins = data.durationMinutes ?? prev.duration_minutes;
        await client.query(
          `INSERT INTO study_sessions (user_id, subject_id, chapter_id, start_time, end_time, duration_minutes)
           VALUES ($1, $2, $3, NOW() - ($4 || ' minutes')::interval, NOW(), $4)`,
          [userId, prev.subject_id, prev.chapter_id, mins]
        );
        if (prev.chapter_id && prev.task_type === "revision") {
          await client.query(
            `UPDATE chapters SET revision_count = revision_count + 1, updated_at = NOW()
             WHERE id = $1 AND user_id = $2`,
            [prev.chapter_id, userId]
          );
        } else if (prev.chapter_id && prev.task_type === "practice") {
          await client.query(
            `UPDATE chapters SET practice_done = TRUE, updated_at = NOW()
             WHERE id = $1 AND user_id = $2`,
            [prev.chapter_id, userId]
          );
        }
        const datesRes = await client.query(
          `SELECT DISTINCT TO_CHAR(start_time AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS d
           FROM study_sessions WHERE user_id = $1 ORDER BY d ASC`,
          [userId]
        );
        const streak = computeStreakFromDates(
          datesRes.rows.map((r) => r.d),
          getTodayIso()
        );
        await client.query(
          `INSERT INTO study_streaks (user_id, current_streak, longest_streak, last_study_date, updated_at)
           VALUES ($1, $2, $3, $4::date, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             current_streak = EXCLUDED.current_streak,
             longest_streak = GREATEST(study_streaks.longest_streak, EXCLUDED.longest_streak),
             last_study_date = EXCLUDED.last_study_date,
             updated_at = NOW()`,
          [userId, streak.currentStreak, streak.longestStreak, streak.lastStudyDate]
        );
      }
      const updated = await client.query(
        `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
                s.name AS subject_name, s.color AS subject_color,
                t.title, t.description, t.task_type, t.scheduled_start,
                t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
         FROM study_tasks t
         LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
         WHERE t.id = $1 AND t.user_id = $2`,
        [taskId, userId]
      );
      return updated.rows[0] ? mapTask(updated.rows[0]) : null;
    });
  },
  async getRecentCompletedTasks(userId, limit = 20) {
    const res = await query(
      `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
              s.name AS subject_name, s.color AS subject_color,
              t.title, t.description, t.task_type, t.scheduled_start,
              t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
       FROM study_tasks t
       LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
       WHERE t.user_id = $1 AND t.status = 'completed'
       ORDER BY t.completed_at DESC NULLS LAST
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows.map(mapTask);
  },
  async getSessionsLastDays(userId, days = 28) {
    const res = await query(
      `SELECT id, subject_id, chapter_id, start_time, end_time, duration_minutes, created_at
       FROM study_sessions
       WHERE user_id = $1 AND start_time >= NOW() - ($2 || ' days')::interval
       ORDER BY start_time ASC`,
      [userId, days]
    );
    return res.rows.map((r) => ({
      id: r.id,
      subjectId: r.subject_id,
      chapterId: r.chapter_id,
      startTime: r.start_time.toISOString(),
      endTime: r.end_time ? r.end_time.toISOString() : null,
      durationMinutes: r.duration_minutes,
      createdAt: r.created_at.toISOString()
    }));
  }
};

// src/server/repositories/subjectRepository.ts
function mapSubject(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    subjectCode: row.subject_code,
    color: row.color,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}
var subjectRepository = {
  async findAllByUser(userId) {
    const res = await query(
      `SELECT id, user_id, name, subject_code, color, created_at, updated_at
       FROM subjects
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [userId]
    );
    return res.rows.map(mapSubject);
  },
  async findById(userId, subjectId) {
    const res = await query(
      `SELECT id, user_id, name, subject_code, color, created_at, updated_at
       FROM subjects
       WHERE id = $1 AND user_id = $2`,
      [subjectId, userId]
    );
    return res.rows[0] ? mapSubject(res.rows[0]) : null;
  },
  async create(userId, data) {
    const res = await query(
      `INSERT INTO subjects (user_id, name, subject_code, color)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, name, subject_code, color, created_at, updated_at`,
      [userId, data.name, data.subjectCode || "", data.color || "#171717"]
    );
    return mapSubject(res.rows[0]);
  },
  async update(userId, subjectId, data) {
    const res = await query(
      `UPDATE subjects
       SET name = $3, subject_code = $4, color = $5, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, name, subject_code, color, created_at, updated_at`,
      [subjectId, userId, data.name, data.subjectCode || "", data.color || "#171717"]
    );
    return res.rows[0] ? mapSubject(res.rows[0]) : null;
  },
  async remove(userId, subjectId) {
    const res = await query(`DELETE FROM subjects WHERE id = $1 AND user_id = $2`, [
      subjectId,
      userId
    ]);
    return (res.rowCount || 0) > 0;
  }
};

// src/server/repositories/analyticsRepository.ts
var analyticsRepository = {
  async getStreak(userId) {
    const res = await query(
      `SELECT current_streak, longest_streak, TO_CHAR(last_study_date, 'YYYY-MM-DD') AS last_study_date
       FROM study_streaks WHERE user_id = $1`,
      [userId]
    );
    if (!res.rows[0]) {
      return { currentStreak: 0, longestStreak: 0, lastStudyDate: null };
    }
    return {
      currentStreak: res.rows[0].current_streak,
      longestStreak: res.rows[0].longest_streak,
      lastStudyDate: res.rows[0].last_study_date
    };
  },
  async recordReadinessSnapshots(userId, scores) {
    for (const item of scores) {
      await query(
        `INSERT INTO readiness_snapshots (user_id, subject_id, score) VALUES ($1, $2, $3)`,
        [userId, item.subjectId, item.score]
      );
    }
  },
  async getDashboardAnalytics(userId) {
    const [profile, subjects2, exams, chapters2, streak, sessions] = await Promise.all([
      profileRepository.getProfile(userId),
      subjectRepository.findAllByUser(userId),
      examRepository.findAllByUser(userId),
      chapterRepository.findAllByUser(userId),
      this.getStreak(userId),
      studyPlanRepository.getSessionsLastDays(userId, 28)
    ]);
    const todayIso = getTodayIso();
    const subjectMap = new Map(subjects2.map((s) => [s.id, s]));
    const subjectReadiness = subjects2.map((subject) => {
      const sChapters = chapters2.filter((c) => c.subjectId === subject.id);
      const sExams = exams.filter((e) => e.subjectId === subject.id);
      return calculateSubjectReadiness(subject, sChapters, sExams, todayIso);
    });
    const totalChapters = chapters2.length;
    const completedChapters = chapters2.filter((c) => c.status === "completed").length;
    const pendingChapters = totalChapters - completedChapters;
    const overallProgressPercent = totalChapters > 0 ? Math.round(completedChapters / totalChapters * 100) : 0;
    const overallReadinessScore = subjectReadiness.length > 0 ? Math.round(
      subjectReadiness.reduce((sum, r) => sum + r.readinessScore, 0) / subjectReadiness.length
    ) : 0;
    const missedDeadlines = chapters2.filter((c) => c.status !== "completed" && c.targetDate && diffDays(todayIso, c.targetDate) < 0).map((c) => ({
      chapterId: c.id,
      subjectId: c.subjectId,
      subjectName: subjectMap.get(c.subjectId)?.name || "Subject",
      title: c.title,
      targetDate: c.targetDate,
      daysOverdue: Math.abs(diffDays(todayIso, c.targetDate))
    })).sort((a, b) => b.daysOverdue - a.daysOverdue);
    const dailyMap = /* @__PURE__ */ new Map();
    const now = /* @__PURE__ */ new Date();
    const dailyStudyHours = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = getTodayIso(d);
      dailyMap.set(iso, 0);
      dailyStudyHours.push({
        date: iso,
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        hours: 0,
        minutes: 0
      });
    }
    for (const s of sessions) {
      const iso = s.startTime.slice(0, 10);
      if (dailyMap.has(iso)) {
        dailyMap.set(iso, (dailyMap.get(iso) || 0) + s.durationMinutes);
      }
    }
    for (const entry of dailyStudyHours) {
      const mins = dailyMap.get(entry.date) || 0;
      entry.minutes = mins;
      entry.hours = Number((mins / 60).toFixed(2));
    }
    const weeklyActivity = [3, 2, 1, 0].map((weeksAgo) => {
      const end = new Date(now);
      end.setDate(now.getDate() - weeksAgo * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const startIso = getTodayIso(start);
      const endIso = getTodayIso(end);
      const matching = sessions.filter((s) => {
        const d = s.startTime.slice(0, 10);
        return d >= startIso && d <= endIso;
      });
      return {
        week: weeksAgo === 0 ? "This Week" : `${weeksAgo}w ago`,
        minutes: matching.reduce((sum, s) => sum + s.durationMinutes, 0),
        tasksCompleted: matching.length
      };
    });
    const warnings = generateSmartWarnings({
      exams,
      subjects: subjects2,
      chapters: chapters2,
      dailyStudyHours: profile.dailyStudyHours,
      todayIso
    });
    return {
      overallProgressPercent,
      overallReadinessScore,
      totalSubjects: subjects2.length,
      totalChapters,
      completedChapters,
      pendingChapters,
      overdueChapters: missedDeadlines.length,
      missedDeadlines,
      streak,
      subjectReadiness,
      dailyStudyHours,
      weeklyActivity,
      warnings,
      readinessDisclaimer: READINESS_DISCLAIMER
    };
  }
};

// src/server/routes/analyticsRoutes.ts
var analyticsRouter = Router();
analyticsRouter.use(requireAuth);
analyticsRouter.get("/analytics/dashboard", async (req, res) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser.id);
    return res.json(analytics);
  } catch (error) {
    console.error("GET /analytics/dashboard error:", error);
    return res.status(500).json({ error: "Failed to compute analytics dashboard." });
  }
});
analyticsRouter.get("/analytics/subjects", async (req, res) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser.id);
    return res.json({
      subjectReadiness: analytics.subjectReadiness,
      readinessDisclaimer: analytics.readinessDisclaimer
    });
  } catch (error) {
    console.error("GET /analytics/subjects error:", error);
    return res.status(500).json({ error: "Failed to load subject analytics." });
  }
});
analyticsRouter.get("/analytics/streaks", async (req, res) => {
  try {
    const streak = await analyticsRepository.getStreak(req.authUser.id);
    return res.json({ streak });
  } catch (error) {
    console.error("GET /analytics/streaks error:", error);
    return res.status(500).json({ error: "Failed to load study streaks." });
  }
});
analyticsRouter.get("/analytics/readiness", async (req, res) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser.id);
    return res.json({
      overallReadinessScore: analytics.overallReadinessScore,
      subjectReadiness: analytics.subjectReadiness,
      readinessDisclaimer: analytics.readinessDisclaimer
    });
  } catch (error) {
    console.error("GET /analytics/readiness error:", error);
    return res.status(500).json({ error: "Failed to calculate readiness." });
  }
});

// src/server/routes/authRoutes.ts
import bcrypt from "bcryptjs";
import { Router as Router2 } from "express";

// src/lib/presets.ts
var PRESET_DISCLAIMER = "Sample schedule for planning purposes only. Dates are editable placeholders and not official board examination dates\u2014please update them once your official board datasheet is published.";
var EXAM_PRESETS = [
  {
    id: "cbse-12-pcm",
    board: "CBSE",
    classLevel: "12",
    stream: "Science (PCM)",
    presetName: "CBSE Class 12 \u2014 Science (PCM) Sample Schedule",
    academicSession: "2026-27",
    disclaimer: PRESET_DISCLAIMER,
    subjects: [
      {
        name: "English Core",
        subjectCode: "301",
        color: "#171717",
        offsetDaysFromStart: 28,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Flamingo Prose: The Last Lesson & Lost Spring", difficulty: "easy", priority: "medium", estimatedHours: 2 },
          { title: "Flamingo Poetry: My Mother at Sixty-Six & Keeping Quiet", difficulty: "easy", priority: "medium", estimatedHours: 1.5 },
          { title: "Vistas: The Third Level & The Tiger King", difficulty: "medium", priority: "medium", estimatedHours: 2 },
          { title: "Formal Writing: Invitations, Letters & Articles", difficulty: "medium", priority: "high", estimatedHours: 2.5 }
        ]
      },
      {
        name: "Physics",
        subjectCode: "042",
        color: "#262626",
        offsetDaysFromStart: 32,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Electric Charges and Fields (Electrostatics)", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Electrostatic Potential and Capacitance", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Current Electricity", difficulty: "medium", priority: "high", estimatedHours: 3.5 },
          { title: "Moving Charges and Magnetism", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Electromagnetic Induction & Alternating Current", difficulty: "medium", priority: "medium", estimatedHours: 3 },
          { title: "Ray Optics and Wave Optics", difficulty: "hard", priority: "high", estimatedHours: 4.5 },
          { title: "Semiconductor Electronics", difficulty: "easy", priority: "medium", estimatedHours: 2.5 }
        ]
      },
      {
        name: "Chemistry",
        subjectCode: "043",
        color: "#404040",
        offsetDaysFromStart: 37,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Solutions", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Electrochemistry", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Chemical Kinetics", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "d and f Block Elements & Coordination Compounds", difficulty: "medium", priority: "medium", estimatedHours: 3.5 },
          { title: "Aldehydes, Ketones and Carboxylic Acids", difficulty: "hard", priority: "high", estimatedHours: 4.5 },
          { title: "Biomolecules", difficulty: "easy", priority: "medium", estimatedHours: 2 }
        ]
      },
      {
        name: "Mathematics",
        subjectCode: "041",
        color: "#525252",
        offsetDaysFromStart: 42,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Matrices and Determinants", difficulty: "easy", priority: "high", estimatedHours: 3 },
          { title: "Continuity and Differentiability", difficulty: "medium", priority: "high", estimatedHours: 4 },
          { title: "Applications of Derivatives", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Integrals and Applications of Integrals", difficulty: "hard", priority: "high", estimatedHours: 5 },
          { title: "Differential Equations", difficulty: "medium", priority: "medium", estimatedHours: 3 },
          { title: "Vectors and Three Dimensional Geometry", difficulty: "medium", priority: "high", estimatedHours: 4 },
          { title: "Probability", difficulty: "medium", priority: "high", estimatedHours: 3 }
        ]
      },
      {
        name: "Computer Science",
        subjectCode: "083",
        color: "#737373",
        offsetDaysFromStart: 47,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Python Revision Tour & Functions", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "File Handling (Text, Binary & CSV)", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Data Structures: Stacks", difficulty: "medium", priority: "high", estimatedHours: 2.5 },
          { title: "Computer Networks", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "SQL Queries & Relational Database Management", difficulty: "medium", priority: "high", estimatedHours: 3.5 }
        ]
      }
    ]
  },
  {
    id: "cbse-10-standard",
    board: "CBSE",
    classLevel: "10",
    stream: "General",
    presetName: "CBSE Class 10 \u2014 Standard Sample Schedule",
    academicSession: "2026-27",
    disclaimer: PRESET_DISCLAIMER,
    subjects: [
      {
        name: "English Language & Literature",
        subjectCode: "184",
        color: "#171717",
        offsetDaysFromStart: 25,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "First Flight: A Letter to God & Nelson Mandela", difficulty: "easy", priority: "medium", estimatedHours: 2 },
          { title: "Grammar: Tenses, Modals & Reported Speech", difficulty: "medium", priority: "high", estimatedHours: 2.5 },
          { title: "Analytical Paragraph & Formal Letters", difficulty: "medium", priority: "high", estimatedHours: 2 }
        ]
      },
      {
        name: "Science",
        subjectCode: "086",
        color: "#262626",
        offsetDaysFromStart: 30,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Chemical Reactions and Equations", difficulty: "easy", priority: "high", estimatedHours: 2.5 },
          { title: "Carbon and its Compounds", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Life Processes", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Light: Reflection and Refraction", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Electricity & Magnetic Effects", difficulty: "hard", priority: "high", estimatedHours: 4 }
        ]
      },
      {
        name: "Social Science",
        subjectCode: "087",
        color: "#404040",
        offsetDaysFromStart: 35,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "The Rise of Nationalism in Europe", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Nationalism in India & Map Work", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Resources and Development & Agriculture", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "Power Sharing, Federalism & Political Parties", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "Sectors of the Indian Economy & Money and Credit", difficulty: "medium", priority: "high", estimatedHours: 2.5 }
        ]
      },
      {
        name: "Mathematics Standard",
        subjectCode: "041",
        color: "#525252",
        offsetDaysFromStart: 40,
        startTime: "10:30",
        endTime: "13:30",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Polynomials & Pair of Linear Equations", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Quadratic Equations & Arithmetic Progressions", difficulty: "medium", priority: "high", estimatedHours: 3.5 },
          { title: "Triangles & Circles", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Introduction to Trigonometry & Applications", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Surface Areas, Volumes & Statistics", difficulty: "medium", priority: "medium", estimatedHours: 3 }
        ]
      }
    ]
  },
  {
    id: "icse-10-standard",
    board: "ICSE",
    classLevel: "10",
    stream: "General",
    presetName: "ICSE Class 10 \u2014 Sample Schedule",
    academicSession: "2026-27",
    disclaimer: PRESET_DISCLAIMER,
    subjects: [
      {
        name: "English Language (Paper 1)",
        subjectCode: "ENG-1",
        color: "#171717",
        offsetDaysFromStart: 24,
        startTime: "11:00",
        endTime: "13:00",
        durationMinutes: 120,
        sampleChapters: [
          { title: "Composition & Directed Writing", difficulty: "medium", priority: "high", estimatedHours: 2.5 },
          { title: "Functional Grammar & Transformation of Sentences", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Precis Writing & Comprehension", difficulty: "easy", priority: "medium", estimatedHours: 2 }
        ]
      },
      {
        name: "Mathematics",
        subjectCode: "MAT",
        color: "#525252",
        offsetDaysFromStart: 29,
        startTime: "11:00",
        endTime: "13:30",
        durationMinutes: 150,
        sampleChapters: [
          { title: "GST, Banking & Shares and Dividends", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "Quadratic Equations & Matrices", difficulty: "medium", priority: "high", estimatedHours: 3.5 },
          { title: "Similarity, Circles & Tangents", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Trigonometrical Identities & Mensuration", difficulty: "hard", priority: "high", estimatedHours: 4 }
        ]
      },
      {
        name: "Physics (Science Paper 1)",
        subjectCode: "PHY",
        color: "#262626",
        offsetDaysFromStart: 33,
        startTime: "11:00",
        endTime: "13:00",
        durationMinutes: 120,
        sampleChapters: [
          { title: "Force, Work, Energy and Power", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Refraction of Light & Spectrum", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Current Electricity & Electromagnetism", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Calorimetry & Radioactivity", difficulty: "medium", priority: "medium", estimatedHours: 3 }
        ]
      },
      {
        name: "Chemistry (Science Paper 2)",
        subjectCode: "CHE",
        color: "#404040",
        offsetDaysFromStart: 37,
        startTime: "11:00",
        endTime: "13:00",
        durationMinutes: 120,
        sampleChapters: [
          { title: "Periodic Table & Chemical Bonding", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "Mole Concept and Stoichiometry", difficulty: "hard", priority: "high", estimatedHours: 3.5 },
          { title: "Electrolysis & Metallurgy", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Organic Chemistry & Study of Compounds", difficulty: "hard", priority: "high", estimatedHours: 4 }
        ]
      }
    ]
  },
  {
    id: "isc-12-science",
    board: "ISC",
    classLevel: "12",
    stream: "Science (PCM)",
    presetName: "ISC Class 12 \u2014 Science Sample Schedule",
    academicSession: "2026-27",
    disclaimer: PRESET_DISCLAIMER,
    subjects: [
      {
        name: "English Literature",
        subjectCode: "801",
        color: "#171717",
        offsetDaysFromStart: 26,
        startTime: "14:00",
        endTime: "17:00",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Macbeth Acts III, IV & V Critical Analysis", difficulty: "medium", priority: "high", estimatedHours: 4 },
          { title: "Prism Short Stories Thematic Review", difficulty: "easy", priority: "medium", estimatedHours: 2.5 },
          { title: "Rhapsody Poems Literary Devices", difficulty: "medium", priority: "medium", estimatedHours: 2.5 }
        ]
      },
      {
        name: "Physics",
        subjectCode: "861",
        color: "#262626",
        offsetDaysFromStart: 31,
        startTime: "14:00",
        endTime: "17:00",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Electrostatics & Gauss Law", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Current Electricity & Kirchhoff Rules", difficulty: "medium", priority: "high", estimatedHours: 3.5 },
          { title: "Magnetism & Alternating Currents", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Wave Optics & Modern Physics", difficulty: "hard", priority: "high", estimatedHours: 4 }
        ]
      },
      {
        name: "Chemistry",
        subjectCode: "862",
        color: "#404040",
        offsetDaysFromStart: 36,
        startTime: "14:00",
        endTime: "17:00",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Solutions & Colligative Properties", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Electrochemistry & Chemical Kinetics", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Coordination Compounds", difficulty: "medium", priority: "high", estimatedHours: 3 },
          { title: "Organic Named Reactions & Biomolecules", difficulty: "hard", priority: "high", estimatedHours: 4.5 }
        ]
      },
      {
        name: "Mathematics",
        subjectCode: "860",
        color: "#525252",
        offsetDaysFromStart: 41,
        startTime: "14:00",
        endTime: "17:00",
        durationMinutes: 180,
        sampleChapters: [
          { title: "Relations, Functions & Inverse Trigonometry", difficulty: "medium", priority: "medium", estimatedHours: 3 },
          { title: "Calculus: Differentiation & Integration", difficulty: "hard", priority: "high", estimatedHours: 5 },
          { title: "Differential Equations & Probability", difficulty: "hard", priority: "high", estimatedHours: 4 },
          { title: "Vectors, 3D Geometry & Linear Programming", difficulty: "medium", priority: "high", estimatedHours: 3.5 }
        ]
      }
    ]
  }
];

// src/server/validators/schemas.ts
import { z } from "zod";
var isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
var timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
var registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password is too long"),
  timezone: z.string().trim().min(2).max(80).optional()
});
var loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required")
});
var profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  timezone: z.string().trim().min(2).max(80).optional(),
  board: z.enum(["CBSE", "ICSE", "ISC", "State Board", "Other"]),
  classLevel: z.enum(["10", "12"]),
  stream: z.string().trim().min(1).max(100),
  schoolName: z.string().trim().max(180).default(""),
  academicSession: z.string().trim().min(4).max(32),
  examYear: z.coerce.number().int().min(2024).max(2035),
  dailyStudyHours: z.coerce.number().min(0.5).max(16),
  preferredStudyTime: z.enum(["Morning", "Afternoon", "Evening", "Night"]),
  onboardingCompleted: z.boolean().optional()
});
var settingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  notificationsEnabled: z.boolean().optional(),
  reminderPreferences: z.object({
    examReminders: z.boolean(),
    importantDateReminders: z.boolean(),
    chapterDeadlines: z.boolean(),
    dailyStudyReminder: z.boolean(),
    incompletePlanWarnings: z.boolean(),
    reminderLeadDays: z.number().int().min(1).max(30),
    dailyReminderTime: z.string().regex(timeRegex)
  }).optional()
});
var subjectSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(120),
  subjectCode: z.string().trim().max(32).optional().default(""),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional().default("#171717")
});
var examSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Examination title is required").max(180),
  examDate: z.string().regex(isoDateRegex, "Date must be YYYY-MM-DD"),
  startTime: z.string().regex(timeRegex).nullable().optional().or(z.literal("")),
  endTime: z.string().regex(timeRegex).nullable().optional().or(z.literal("")),
  durationMinutes: z.coerce.number().int().min(15).max(600).optional().default(180),
  timezone: z.string().trim().min(2).max(80).optional().default("Asia/Kolkata"),
  venue: z.string().trim().max(240).optional().default(""),
  status: z.enum(["upcoming", "completed", "postponed", "cancelled"]).optional().default("upcoming"),
  notes: z.string().trim().max(2e3).optional().default(""),
  isSample: z.boolean().optional().default(false)
});
var importantDateSchema = z.object({
  title: z.string().trim().min(1, "Event title is required").max(180),
  category: z.enum([
    "practical",
    "admit_card",
    "pre_board",
    "internal_assessment",
    "project_submission",
    "assignment_deadline",
    "viva",
    "result_declaration",
    "other"
  ]),
  eventDate: z.string().regex(isoDateRegex, "Date must be YYYY-MM-DD"),
  eventTime: z.string().regex(timeRegex).nullable().optional().or(z.literal("")),
  timezone: z.string().trim().min(2).max(80).optional().default("Asia/Kolkata"),
  description: z.string().trim().max(2e3).optional().default(""),
  reminderEnabled: z.boolean().optional().default(true),
  status: z.enum(["pending", "completed"]).optional().default("pending")
});
var chapterSchema = z.object({
  title: z.string().trim().min(1, "Chapter title is required").max(200),
  description: z.string().trim().max(2e3).optional().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]).optional().default("medium"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  estimatedHours: z.coerce.number().min(0.25).max(100).optional().default(2),
  targetDate: z.string().regex(isoDateRegex).nullable().optional().or(z.literal("")),
  status: z.enum(["not_started", "in_progress", "completed"]).optional().default("not_started"),
  revisionCount: z.coerce.number().int().min(0).max(50).optional().default(0),
  practiceDone: z.boolean().optional().default(false),
  notes: z.string().trim().max(4e3).optional().default(""),
  position: z.coerce.number().int().min(0).optional()
});
var reorderChaptersSchema = z.object({
  chapterIds: z.array(z.string().uuid()).min(1)
});
var createStudyTaskSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  chapterId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().trim().max(1e3).optional().default(""),
  taskType: z.enum(["study", "revision", "practice", "custom"]).optional().default("custom"),
  durationMinutes: z.coerce.number().int().min(10).max(360).default(45)
});
var updateStudyTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1e3).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(360).optional(),
  elapsedSeconds: z.coerce.number().int().min(0).optional(),
  status: z.enum(["pending", "in_progress", "completed", "skipped", "rescheduled"]).optional()
});
var applyPresetSchema = z.object({
  presetId: z.string().trim().min(1).max(100),
  startDate: z.string().regex(isoDateRegex).optional(),
  replaceExisting: z.boolean().optional().default(false)
});

// src/server/routes/authRoutes.ts
var authRouter = Router2();
authRouter.post("/auth/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid registration data" });
    }
    const { name, email, password, timezone } = parsed.data;
    const existing = await userRepository.findByEmailWithHash(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await userRepository.createWithDefaults({
      name,
      email,
      passwordHash,
      timezone: timezone || "Asia/Kolkata"
    });
    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, refresh.tokenHash, refresh.expiresAt);
    setAuthCookies(res, accessToken, refresh.token);
    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id)
    ]);
    return res.status(201).json({ user, profile, settings, accessToken });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return res.status(503).json({
        error: "Database is not configured on this server. Add DATABASE_URL (or SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME) in Vercel Environment Variables, or try Demo Mode."
      });
    }
    console.error("Register error:", error);
    return res.status(500).json({ error: "Unable to complete registration right now." });
  }
});
authRouter.post("/auth/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid credentials" });
    }
    const { email, password } = parsed.data;
    const existing = await userRepository.findByEmailWithHash(email);
    if (!existing || !existing.passwordHash) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, existing.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const user = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      emailVerified: existing.emailVerified,
      timezone: existing.timezone,
      createdAt: existing.createdAt
    };
    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, refresh.tokenHash, refresh.expiresAt);
    setAuthCookies(res, accessToken, refresh.token);
    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id)
    ]);
    return res.json({ user, profile, settings, accessToken });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return res.status(503).json({
        error: "Database is not configured on this server. Add DATABASE_URL (or SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME) in Vercel Environment Variables, or try Demo Mode."
      });
    }
    console.error("Login error:", error);
    return res.status(500).json({ error: "Unable to sign in right now." });
  }
});
authRouter.post("/auth/refresh", async (req, res) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    if (!rawToken || typeof rawToken !== "string") {
      return res.status(401).json({ error: "Refresh token missing." });
    }
    const payload = verifyRefreshToken(rawToken);
    if (!payload) {
      clearAuthCookies(res);
      return res.status(401).json({ error: "Invalid refresh token." });
    }
    const tokenHash = hashToken(rawToken);
    const stored = await userRepository.findValidRefreshToken(tokenHash);
    if (!stored || stored.userId !== payload.sub) {
      clearAuthCookies(res);
      return res.status(401).json({ error: "Refresh token revoked or expired." });
    }
    await userRepository.revokeRefreshToken(tokenHash);
    const user = await userRepository.findById(stored.userId);
    if (!user) {
      clearAuthCookies(res);
      return res.status(401).json({ error: "Account not found." });
    }
    const accessToken = signAccessToken(user);
    const nextRefresh = signRefreshToken(user.id);
    await userRepository.storeRefreshToken(user.id, nextRefresh.tokenHash, nextRefresh.expiresAt);
    setAuthCookies(res, accessToken, nextRefresh.token);
    return res.json({ accessToken, user });
  } catch (error) {
    console.error("Refresh error:", error);
    return res.status(500).json({ error: "Could not refresh session." });
  }
});
authRouter.post("/auth/logout", async (req, res) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (rawToken && typeof rawToken === "string") {
      await userRepository.revokeRefreshToken(hashToken(rawToken));
    }
    clearAuthCookies(res);
    return res.json({ ok: true });
  } catch (error) {
    console.error("Logout error:", error);
    clearAuthCookies(res);
    return res.json({ ok: true });
  }
});
authRouter.get("/auth/me", requireAuth, async (req, res) => {
  try {
    const user = req.authUser;
    const [profile, settings] = await Promise.all([
      profileRepository.getProfile(user.id),
      profileRepository.getSettings(user.id)
    ]);
    return res.json({ user, profile, settings });
  } catch (error) {
    console.error("Auth me error:", error);
    return res.status(500).json({ error: "Unable to load account profile." });
  }
});
authRouter.put("/profile", requireAuth, async (req, res) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid profile data" });
    }
    const userId = req.authUser.id;
    const data = parsed.data;
    let updatedUser = req.authUser;
    if (data.name || data.timezone) {
      const next = await userRepository.updateUser(userId, {
        name: data.name,
        timezone: data.timezone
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
      onboardingCompleted: data.onboardingCompleted ?? true
    });
    return res.json({ user: updatedUser, profile });
  } catch (error) {
    console.error("Profile update error:", error);
    return res.status(500).json({ error: "Failed to save student profile." });
  }
});
authRouter.put("/settings", requireAuth, async (req, res) => {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid settings" });
    }
    const settings = await profileRepository.updateSettings(req.authUser.id, parsed.data);
    return res.json({ settings });
  } catch (error) {
    console.error("Settings update error:", error);
    return res.status(500).json({ error: "Failed to update settings." });
  }
});
authRouter.get("/presets", (_req, res) => {
  res.json({ presets: EXAM_PRESETS });
});

// src/server/routes/calendarRoutes.ts
import { Router as Router3 } from "express";

// src/lib/ics.ts
function escapeIcsText(value) {
  return (value || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
function formatIcsDateTime(dateStr, timeStr) {
  const cleanDate = dateStr.slice(0, 10).replace(/-/g, "");
  if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) {
    return cleanDate;
  }
  const [hh, mm] = timeStr.slice(0, 5).split(":");
  return `${cleanDate}T${hh}${mm}00`;
}
function addMinutesToTime(timeStr, minutesToAdd) {
  const [hh, mm] = timeStr.slice(0, 5).split(":").map(Number);
  const total = hh * 60 + mm + minutesToAdd;
  const endH = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${endH}:${endM}`;
}
function getDtstamp() {
  return (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}
function buildExamIcsEvent(exam) {
  const hasTime = Boolean(exam.startTime && /^\d{2}:\d{2}/.test(exam.startTime));
  const startLine = hasTime ? `DTSTART:${formatIcsDateTime(exam.examDate, exam.startTime)}` : `DTSTART;VALUE=DATE:${formatIcsDateTime(exam.examDate, null)}`;
  const endTime = exam.endTime && /^\d{2}:\d{2}/.test(exam.endTime) ? exam.endTime : hasTime ? addMinutesToTime(exam.startTime, exam.durationMinutes || 180) : null;
  const endLine = hasTime ? `DTEND:${formatIcsDateTime(exam.examDate, endTime)}` : `DTEND;VALUE=DATE:${formatIcsDateTime(exam.examDate, null)}`;
  const summary = exam.subjectCode ? `${exam.title} (${exam.subjectCode})` : exam.title;
  const descParts = [
    exam.isSample ? "Sample schedule item \u2014 verify with official board timetable." : "",
    exam.notes || ""
  ].filter(Boolean);
  return [
    "BEGIN:VEVENT",
    `UID:boardmate-exam-${exam.id}@boardmate.app`,
    `DTSTAMP:${getDtstamp()}`,
    startLine,
    endLine,
    `SUMMARY:${escapeIcsText(summary)}`,
    exam.venue ? `LOCATION:${escapeIcsText(exam.venue)}` : "",
    descParts.length > 0 ? `DESCRIPTION:${escapeIcsText(descParts.join(" "))}` : "",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Board Exam Tomorrow: ${exam.title}`)}`,
    "END:VALARM",
    "END:VEVENT"
  ].filter(Boolean).join("\r\n");
}
function buildImportantDateIcsEvent(item) {
  const hasTime = Boolean(item.eventTime && /^\d{2}:\d{2}/.test(item.eventTime));
  const startLine = hasTime ? `DTSTART:${formatIcsDateTime(item.eventDate, item.eventTime)}` : `DTSTART;VALUE=DATE:${formatIcsDateTime(item.eventDate, null)}`;
  const endLine = hasTime ? `DTEND:${formatIcsDateTime(item.eventDate, addMinutesToTime(item.eventTime, 60))}` : `DTEND;VALUE=DATE:${formatIcsDateTime(item.eventDate, null)}`;
  return [
    "BEGIN:VEVENT",
    `UID:boardmate-event-${item.id}@boardmate.app`,
    `DTSTAMP:${getDtstamp()}`,
    startLine,
    endLine,
    `SUMMARY:${escapeIcsText(item.title)}`,
    `CATEGORIES:${escapeIcsText(item.category.toUpperCase())}`,
    item.description ? `DESCRIPTION:${escapeIcsText(item.description)}` : "",
    "END:VEVENT"
  ].filter(Boolean).join("\r\n");
}
function generateIcsCalendar(exams, importantDates2 = []) {
  const events = [
    ...exams.map(buildExamIcsEvent),
    ...importantDates2.map(buildImportantDateIcsEvent)
  ];
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BoardMate//Board Examination Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:BoardMate Exam Schedule",
    ...events,
    "END:VCALENDAR",
    ""
  ].join("\r\n");
}

// src/server/repositories/eventRepository.ts
function mapEvent(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    eventDate: row.event_date,
    eventTime: row.event_time || null,
    timezone: row.timezone,
    description: row.description,
    reminderEnabled: row.reminder_enabled,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}
var eventRepository = {
  async findAllByUser(userId) {
    const res = await query(
      `SELECT id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
              event_time, timezone, description, reminder_enabled, status, created_at, updated_at
       FROM important_dates
       WHERE user_id = $1
       ORDER BY event_date ASC, event_time ASC NULLS LAST`,
      [userId]
    );
    return res.rows.map(mapEvent);
  },
  async create(userId, data) {
    const res = await query(
      `INSERT INTO important_dates (
         user_id, title, category, event_date, event_time, timezone, description, reminder_enabled, status
       )
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9)
       RETURNING id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                 event_time, timezone, description, reminder_enabled, status, created_at, updated_at`,
      [
        userId,
        data.title,
        data.category,
        data.eventDate,
        data.eventTime || null,
        data.timezone || "Asia/Kolkata",
        data.description || "",
        data.reminderEnabled,
        data.status || "pending"
      ]
    );
    return mapEvent(res.rows[0]);
  },
  async update(userId, eventId, data) {
    const res = await query(
      `UPDATE important_dates
       SET title = $3, category = $4, event_date = $5::date, event_time = $6,
           timezone = $7, description = $8, reminder_enabled = $9, status = $10, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                 event_time, timezone, description, reminder_enabled, status, created_at, updated_at`,
      [
        eventId,
        userId,
        data.title,
        data.category,
        data.eventDate,
        data.eventTime || null,
        data.timezone || "Asia/Kolkata",
        data.description || "",
        data.reminderEnabled,
        data.status
      ]
    );
    return res.rows[0] ? mapEvent(res.rows[0]) : null;
  },
  async remove(userId, eventId) {
    const res = await query(`DELETE FROM important_dates WHERE id = $1 AND user_id = $2`, [
      eventId,
      userId
    ]);
    return (res.rowCount || 0) > 0;
  }
};

// src/server/routes/calendarRoutes.ts
var calendarRouter = Router3();
calendarRouter.use(requireAuth);
calendarRouter.get("/calendar", async (req, res) => {
  try {
    const userId = req.authUser.id;
    const [exams, events, chapters2] = await Promise.all([
      examRepository.findAllByUser(userId),
      eventRepository.findAllByUser(userId),
      chapterRepository.findAllByUser(userId)
    ]);
    return res.json({
      exams,
      events,
      chapterDeadlines: chapters2.filter((c) => Boolean(c.targetDate))
    });
  } catch (error) {
    console.error("GET /calendar error:", error);
    return res.status(500).json({ error: "Failed to load calendar items." });
  }
});
calendarRouter.get("/calendar/export/ics", async (req, res) => {
  try {
    const userId = req.authUser.id;
    const examId = typeof req.query.examId === "string" ? req.query.examId : void 0;
    if (examId) {
      if (!isValidUuid(examId)) {
        return res.status(400).json({ error: "Invalid exam ID." });
      }
      const exam = await examRepository.findById(userId, examId);
      if (!exam) return res.status(404).json({ error: "Examination not found." });
      const ics2 = generateIcsCalendar([exam], []);
      res.setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="boardmate-exam-${exam.examDate}.ics"`);
      return res.send(ics2);
    }
    const [exams, events] = await Promise.all([
      examRepository.findAllByUser(userId),
      eventRepository.findAllByUser(userId)
    ]);
    const ics = generateIcsCalendar(exams, events);
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="boardmate-schedule.ics"');
    return res.send(ics);
  } catch (error) {
    console.error("GET /calendar/export/ics error:", error);
    return res.status(500).json({ error: "Failed to export calendar file." });
  }
});

// src/server/routes/eventRoutes.ts
import { Router as Router4 } from "express";
var eventRouter = Router4();
eventRouter.use(requireAuth);
eventRouter.get("/events", async (req, res) => {
  try {
    const events = await eventRepository.findAllByUser(req.authUser.id);
    return res.json({ events });
  } catch (error) {
    console.error("GET /events error:", error);
    return res.status(500).json({ error: "Failed to load important dates." });
  }
});
eventRouter.post("/events", async (req, res) => {
  try {
    const parsed = importantDateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid event data" });
    }
    const event = await eventRepository.create(req.authUser.id, {
      ...parsed.data,
      eventTime: parsed.data.eventTime || null
    });
    return res.status(201).json({ event });
  } catch (error) {
    console.error("POST /events error:", error);
    return res.status(500).json({ error: "Failed to create academic event." });
  }
});
eventRouter.put("/events/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid event ID." });
    }
    const parsed = importantDateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid event data" });
    }
    const event = await eventRepository.update(req.authUser.id, req.params.id, {
      ...parsed.data,
      eventTime: parsed.data.eventTime || null
    });
    if (!event) return res.status(404).json({ error: "Important date not found." });
    return res.json({ event });
  } catch (error) {
    console.error("PUT /events/:id error:", error);
    return res.status(500).json({ error: "Failed to update academic event." });
  }
});
eventRouter.delete("/events/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid event ID." });
    }
    const ok = await eventRepository.remove(req.authUser.id, req.params.id);
    if (!ok) return res.status(404).json({ error: "Important date not found." });
    return res.json({ ok: true });
  } catch (error) {
    console.error("DELETE /events/:id error:", error);
    return res.status(500).json({ error: "Failed to delete academic event." });
  }
});

// src/server/routes/examRoutes.ts
import { Router as Router5 } from "express";
var examRouter = Router5();
examRouter.use(requireAuth);
examRouter.get("/exams", async (req, res) => {
  try {
    const exams = await examRepository.findAllByUser(req.authUser.id);
    return res.json({ exams });
  } catch (error) {
    console.error("GET /exams error:", error);
    return res.status(500).json({ error: "Failed to load examinations." });
  }
});
examRouter.get("/exams/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid examination ID." });
    }
    const exam = await examRepository.findById(req.authUser.id, req.params.id);
    if (!exam) return res.status(404).json({ error: "Examination not found." });
    return res.json({ exam });
  } catch (error) {
    console.error("GET /exams/:id error:", error);
    return res.status(500).json({ error: "Failed to load examination details." });
  }
});
examRouter.post("/exams", async (req, res) => {
  try {
    const parsed = examSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid exam data" });
    }
    const userId = req.authUser.id;
    const data = parsed.data;
    if (data.subjectId) {
      const ownsSubject = await subjectRepository.findById(userId, data.subjectId);
      if (!ownsSubject) {
        return res.status(400).json({ error: "Selected subject does not exist." });
      }
    }
    const exam = await examRepository.create(userId, {
      ...data,
      startTime: data.startTime || null,
      endTime: data.endTime || null
    });
    return res.status(201).json({ exam });
  } catch (error) {
    console.error("POST /exams error:", error);
    return res.status(500).json({ error: "Failed to create examination." });
  }
});
examRouter.put("/exams/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid examination ID." });
    }
    const parsed = examSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid exam data" });
    }
    const userId = req.authUser.id;
    const data = parsed.data;
    if (data.subjectId) {
      const ownsSubject = await subjectRepository.findById(userId, data.subjectId);
      if (!ownsSubject) {
        return res.status(400).json({ error: "Selected subject does not exist." });
      }
    }
    const exam = await examRepository.update(userId, req.params.id, {
      ...data,
      startTime: data.startTime || null,
      endTime: data.endTime || null
    });
    if (!exam) return res.status(404).json({ error: "Examination not found." });
    return res.json({ exam });
  } catch (error) {
    console.error("PUT /exams/:id error:", error);
    return res.status(500).json({ error: "Failed to update examination." });
  }
});
examRouter.post("/exams/:id/duplicate", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid examination ID." });
    }
    const exam = await examRepository.duplicate(req.authUser.id, req.params.id);
    if (!exam) return res.status(404).json({ error: "Examination not found." });
    return res.status(201).json({ exam });
  } catch (error) {
    console.error("POST /exams/:id/duplicate error:", error);
    return res.status(500).json({ error: "Failed to duplicate examination." });
  }
});
examRouter.delete("/exams/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid examination ID." });
    }
    const ok = await examRepository.remove(req.authUser.id, req.params.id);
    if (!ok) return res.status(404).json({ error: "Examination not found." });
    return res.json({ ok: true });
  } catch (error) {
    console.error("DELETE /exams/:id error:", error);
    return res.status(500).json({ error: "Failed to delete examination." });
  }
});
examRouter.post("/exams/apply-preset", async (req, res) => {
  try {
    const parsed = applyPresetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid preset selection." });
    }
    const preset = EXAM_PRESETS.find((p) => p.id === parsed.data.presetId);
    if (!preset) {
      return res.status(404).json({ error: "Selected preset not found." });
    }
    const userId = req.authUser.id;
    const existingSubjects = await subjectRepository.findAllByUser(userId);
    const subjectByName = new Map(existingSubjects.map((s) => [s.name.toLowerCase(), s]));
    const baseDate = parsed.data.startDate ? /* @__PURE__ */ new Date(`${parsed.data.startDate}T00:00:00Z`) : /* @__PURE__ */ new Date();
    const createdExams = [];
    const createdSubjects = [];
    for (const item of preset.subjects) {
      let subject = subjectByName.get(item.name.toLowerCase());
      if (!subject) {
        subject = await subjectRepository.create(userId, {
          name: item.name,
          subjectCode: item.subjectCode,
          color: item.color
        });
        subjectByName.set(item.name.toLowerCase(), subject);
        createdSubjects.push(subject);
        const examDateObj2 = new Date(baseDate.getTime() + item.offsetDaysFromStart * 864e5);
        for (let idx = 0; idx < item.sampleChapters.length; idx++) {
          const ch = item.sampleChapters[idx];
          const daysBeforeExam = Math.max(4, Math.round((item.sampleChapters.length - idx) / item.sampleChapters.length * (item.offsetDaysFromStart - 5)));
          const targetObj = new Date(examDateObj2.getTime() - daysBeforeExam * 864e5);
          const targetIso = targetObj.toISOString().slice(0, 10);
          await chapterRepository.create(userId, subject.id, {
            title: ch.title,
            description: `${preset.board} Class ${preset.classLevel} syllabus topic`,
            difficulty: ch.difficulty,
            priority: ch.priority,
            estimatedHours: ch.estimatedHours,
            targetDate: targetIso,
            status: "not_started",
            notes: "",
            position: idx
          });
        }
      }
      const examDateObj = new Date(baseDate.getTime() + item.offsetDaysFromStart * 864e5);
      const examDateIso = examDateObj.toISOString().slice(0, 10);
      const exam = await examRepository.create(userId, {
        subjectId: subject.id,
        title: `${item.name} Board Examination`,
        examDate: examDateIso,
        startTime: item.startTime,
        endTime: item.endTime,
        durationMinutes: item.durationMinutes,
        timezone: req.authUser.timezone || "Asia/Kolkata",
        venue: "Board Examination Center (Update from Admit Card)",
        status: "upcoming",
        notes: "Sample schedule date \u2014 edit once official board timetable is confirmed.",
        isSample: true
      });
      createdExams.push(exam);
    }
    return res.status(201).json({
      presetName: preset.presetName,
      disclaimer: preset.disclaimer,
      createdExamsCount: createdExams.length,
      createdSubjectsCount: createdSubjects.length
    });
  } catch (error) {
    console.error("POST /exams/apply-preset error:", error);
    return res.status(500).json({ error: "Failed to apply sample schedule preset." });
  }
});

// src/server/routes/notificationRoutes.ts
import { Router as Router6 } from "express";

// src/server/repositories/notificationRepository.ts
function mapNotification(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: row.is_read,
    dismissed: row.dismissed,
    scheduledAt: row.scheduled_at ? row.scheduled_at.toISOString() : null,
    sentAt: row.sent_at ? row.sent_at.toISOString() : null,
    createdAt: row.created_at.toISOString()
  };
}
var notificationRepository = {
  async findAllByUser(userId) {
    const res = await query(
      `SELECT id, title, message, type, is_read, dismissed, scheduled_at, sent_at, created_at
       FROM notifications
       WHERE user_id = $1 AND dismissed = FALSE
       ORDER BY created_at DESC
       LIMIT 60`,
      [userId]
    );
    return res.rows.map(mapNotification);
  },
  async createUnique(userId, data) {
    const existing = await query(
      `SELECT id FROM notifications WHERE user_id = $1 AND dedup_key = $2 LIMIT 1`,
      [userId, data.dedupKey]
    );
    if (existing.rows.length > 0) return;
    await query(
      `INSERT INTO notifications (user_id, title, message, type, dedup_key, sent_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [userId, data.title, data.message, data.type, data.dedupKey]
    );
  },
  async markRead(userId, notificationId, isRead) {
    const res = await query(
      `UPDATE notifications SET is_read = $3 WHERE id = $1 AND user_id = $2`,
      [notificationId, userId, isRead]
    );
    return (res.rowCount || 0) > 0;
  },
  async markAllRead(userId) {
    await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND dismissed = FALSE`, [
      userId
    ]);
  },
  async dismiss(userId, notificationId) {
    const res = await query(
      `UPDATE notifications SET dismissed = TRUE, is_read = TRUE WHERE id = $1 AND user_id = $2`,
      [notificationId, userId]
    );
    return (res.rowCount || 0) > 0;
  }
};

// src/server/services/reminderService.ts
async function syncUserReminders(userId) {
  const [settings, exams, events, chapters2, todayPlan] = await Promise.all([
    profileRepository.getSettings(userId),
    examRepository.findAllByUser(userId),
    eventRepository.findAllByUser(userId),
    chapterRepository.findAllByUser(userId),
    studyPlanRepository.getPlanForDate(userId, getTodayIso())
  ]);
  if (!settings.notificationsEnabled) return;
  const prefs = settings.reminderPreferences;
  const todayIso = getTodayIso();
  const leadDays = prefs.reminderLeadDays || 3;
  if (prefs.examReminders) {
    for (const exam of exams) {
      if (exam.status !== "upcoming") continue;
      const days = diffDays(todayIso, exam.examDate);
      if (days >= 0 && days <= leadDays) {
        await notificationRepository.createUnique(userId, {
          title: days === 0 ? `Exam Today: ${exam.title}` : `Upcoming Exam in ${days}d: ${exam.title}`,
          message: days === 0 ? `${exam.title} is scheduled today${exam.startTime ? ` at ${exam.startTime}` : ""}${exam.venue ? ` (${exam.venue})` : ""}.` : `${exam.title} is on ${exam.examDate}. Review your high-priority revision notes.`,
          type: "exam",
          dedupKey: `exam:${exam.id}:${todayIso}`
        });
      }
    }
  }
  if (prefs.importantDateReminders) {
    for (const ev of events) {
      if (ev.status === "completed" || !ev.reminderEnabled) continue;
      const days = diffDays(todayIso, ev.eventDate);
      if (days >= 0 && days <= leadDays) {
        await notificationRepository.createUnique(userId, {
          title: days === 0 ? `Due Today: ${ev.title}` : `Academic Event in ${days}d: ${ev.title}`,
          message: `${ev.title} (${ev.category.replace(/_/g, " ")}) is scheduled for ${ev.eventDate}.`,
          type: "important_date",
          dedupKey: `event:${ev.id}:${todayIso}`
        });
      }
    }
  }
  if (prefs.chapterDeadlines) {
    const overdueCount = chapters2.filter(
      (c) => c.status !== "completed" && c.targetDate && diffDays(todayIso, c.targetDate) < 0
    ).length;
    if (overdueCount > 0) {
      await notificationRepository.createUnique(userId, {
        title: `${overdueCount} Overdue Chapter ${overdueCount === 1 ? "Target" : "Targets"}`,
        message: `You have ${overdueCount} pending chapter(s) past their target completion date. Check your Preparation Timeline to reschedule.`,
        type: "deadline",
        dedupKey: `overdue:${todayIso}:${overdueCount}`
      });
    }
  }
  if (prefs.incompletePlanWarnings && todayPlan && todayPlan.tasks.length > 0) {
    const pendingTasks = todayPlan.tasks.filter((t) => t.status === "pending" || t.status === "in_progress");
    if (pendingTasks.length > 0 && (/* @__PURE__ */ new Date()).getHours() >= 18) {
      await notificationRepository.createUnique(userId, {
        title: "Incomplete Study Plan for Today",
        message: `You still have ${pendingTasks.length} pending study task(s) left in today's plan.`,
        type: "study_plan",
        dedupKey: `incomplete-plan:${todayIso}`
      });
    }
  }
  const completedChapters = chapters2.filter((c) => c.status === "completed").length;
  if (completedChapters > 0 && completedChapters % 5 === 0) {
    await notificationRepository.createUnique(userId, {
      title: `Milestone Reached: ${completedChapters} Chapters Completed`,
      message: `Great consistency! You have completed ${completedChapters} syllabus chapters toward your board examinations.`,
      type: "achievement",
      dedupKey: `achievement:chapters:${completedChapters}`
    });
  }
}

// src/server/routes/notificationRoutes.ts
var notificationRouter = Router6();
notificationRouter.use(requireAuth);
notificationRouter.get("/notifications", async (req, res) => {
  try {
    const userId = req.authUser.id;
    await syncUserReminders(userId);
    const notifications2 = await notificationRepository.findAllByUser(userId);
    return res.json({ notifications: notifications2 });
  } catch (error) {
    console.error("GET /notifications error:", error);
    return res.status(500).json({ error: "Failed to load notifications." });
  }
});
notificationRouter.patch("/notifications/:id/read", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid notification ID." });
    }
    const isRead = typeof req.body?.isRead === "boolean" ? req.body.isRead : true;
    await notificationRepository.markRead(req.authUser.id, req.params.id, isRead);
    return res.json({ ok: true });
  } catch (error) {
    console.error("PATCH /notifications/:id/read error:", error);
    return res.status(500).json({ error: "Failed to update notification." });
  }
});
notificationRouter.post("/notifications/read-all", async (req, res) => {
  try {
    await notificationRepository.markAllRead(req.authUser.id);
    return res.json({ ok: true });
  } catch (error) {
    console.error("POST /notifications/read-all error:", error);
    return res.status(500).json({ error: "Failed to mark notifications read." });
  }
});
notificationRouter.patch("/notifications/:id/dismiss", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid notification ID." });
    }
    await notificationRepository.dismiss(req.authUser.id, req.params.id);
    return res.json({ ok: true });
  } catch (error) {
    console.error("PATCH /notifications/:id/dismiss error:", error);
    return res.status(500).json({ error: "Failed to dismiss notification." });
  }
});

// src/server/routes/studyPlanRoutes.ts
import { Router as Router7 } from "express";
var studyPlanRouter = Router7();
studyPlanRouter.use(requireAuth);
async function buildOrGenerateTodayPlan(userId, forceRegenerate) {
  const todayIso = getTodayIso();
  if (!forceRegenerate) {
    const existing = await studyPlanRepository.getPlanForDate(userId, todayIso);
    if (existing && existing.tasks.length > 0) return existing;
  }
  const [profile, exams, subjects2, chapters2] = await Promise.all([
    profileRepository.getProfile(userId),
    examRepository.findAllByUser(userId),
    subjectRepository.findAllByUser(userId),
    chapterRepository.findAllByUser(userId)
  ]);
  const draft = generateDailyStudyPlanDraft({
    exams,
    subjects: subjects2,
    chapters: chapters2,
    dailyStudyHours: profile.dailyStudyHours,
    todayIso
  });
  return studyPlanRepository.saveGeneratedPlan(userId, todayIso, draft.tasks, true);
}
studyPlanRouter.get("/study-plan/today", async (req, res) => {
  try {
    const userId = req.authUser.id;
    const [plan, history] = await Promise.all([
      buildOrGenerateTodayPlan(userId, false),
      studyPlanRepository.getRecentCompletedTasks(userId, 20)
    ]);
    return res.json({ plan, history });
  } catch (error) {
    console.error("GET /study-plan/today error:", error);
    return res.status(500).json({ error: "Failed to load today study plan." });
  }
});
studyPlanRouter.post("/study-plan/generate", async (req, res) => {
  try {
    const userId = req.authUser.id;
    const plan = await buildOrGenerateTodayPlan(userId, true);
    const history = await studyPlanRepository.getRecentCompletedTasks(userId, 20);
    return res.json({ plan, history });
  } catch (error) {
    console.error("POST /study-plan/generate error:", error);
    return res.status(500).json({ error: "Failed to generate study plan." });
  }
});
studyPlanRouter.post("/study-plan/reschedule", async (req, res) => {
  try {
    const userId = req.authUser.id;
    const plan = await buildOrGenerateTodayPlan(userId, true);
    const history = await studyPlanRepository.getRecentCompletedTasks(userId, 20);
    return res.json({ plan, history });
  } catch (error) {
    console.error("POST /study-plan/reschedule error:", error);
    return res.status(500).json({ error: "Failed to reschedule study plan." });
  }
});
studyPlanRouter.post("/study-plan/tasks", async (req, res) => {
  try {
    const parsed = createStudyTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid task data" });
    }
    const plan = await studyPlanRepository.addCustomTask(req.authUser.id, getTodayIso(), parsed.data);
    return res.status(201).json({ plan });
  } catch (error) {
    console.error("POST /study-plan/tasks error:", error);
    return res.status(500).json({ error: "Failed to add custom study task." });
  }
});
studyPlanRouter.put("/study-tasks/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid task ID." });
    }
    const parsed = updateStudyTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid task update" });
    }
    const task = await studyPlanRepository.updateTask(req.authUser.id, req.params.id, parsed.data);
    if (!task) return res.status(404).json({ error: "Study task not found." });
    const [plan, history] = await Promise.all([
      studyPlanRepository.getPlanForDate(req.authUser.id, getTodayIso()),
      studyPlanRepository.getRecentCompletedTasks(req.authUser.id, 20)
    ]);
    return res.json({ task, plan, history });
  } catch (error) {
    console.error("PUT /study-tasks/:id error:", error);
    return res.status(500).json({ error: "Failed to update study task." });
  }
});
studyPlanRouter.patch("/study-tasks/:id/complete", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid task ID." });
    }
    const task = await studyPlanRepository.updateTask(req.authUser.id, req.params.id, {
      status: "completed"
    });
    if (!task) return res.status(404).json({ error: "Study task not found." });
    const [plan, history] = await Promise.all([
      studyPlanRepository.getPlanForDate(req.authUser.id, getTodayIso()),
      studyPlanRepository.getRecentCompletedTasks(req.authUser.id, 20)
    ]);
    return res.json({ task, plan, history });
  } catch (error) {
    console.error("PATCH /study-tasks/:id/complete error:", error);
    return res.status(500).json({ error: "Failed to complete study task." });
  }
});

// src/server/routes/subjectRoutes.ts
import { Router as Router8 } from "express";
var subjectRouter = Router8();
subjectRouter.use(requireAuth);
subjectRouter.get("/subjects", async (req, res) => {
  try {
    const [subjects2, chapters2] = await Promise.all([
      subjectRepository.findAllByUser(req.authUser.id),
      chapterRepository.findAllByUser(req.authUser.id)
    ]);
    return res.json({ subjects: subjects2, chapters: chapters2 });
  } catch (error) {
    console.error("GET /subjects error:", error);
    return res.status(500).json({ error: "Failed to load subjects." });
  }
});
subjectRouter.post("/subjects", async (req, res) => {
  try {
    const parsed = subjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid subject data" });
    }
    const subject = await subjectRepository.create(req.authUser.id, parsed.data);
    return res.status(201).json({ subject });
  } catch (error) {
    console.error("POST /subjects error:", error);
    return res.status(500).json({ error: "Failed to create subject." });
  }
});
subjectRouter.put("/subjects/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid subject ID." });
    }
    const parsed = subjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid subject data" });
    }
    const subject = await subjectRepository.update(req.authUser.id, req.params.id, parsed.data);
    if (!subject) return res.status(404).json({ error: "Subject not found." });
    return res.json({ subject });
  } catch (error) {
    console.error("PUT /subjects/:id error:", error);
    return res.status(500).json({ error: "Failed to update subject." });
  }
});
subjectRouter.delete("/subjects/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid subject ID." });
    }
    const ok = await subjectRepository.remove(req.authUser.id, req.params.id);
    if (!ok) return res.status(404).json({ error: "Subject not found." });
    return res.json({ ok: true });
  } catch (error) {
    console.error("DELETE /subjects/:id error:", error);
    return res.status(500).json({ error: "Failed to delete subject." });
  }
});
subjectRouter.get("/subjects/:id/chapters", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid subject ID." });
    }
    const chapters2 = await chapterRepository.findBySubject(req.authUser.id, req.params.id);
    return res.json({ chapters: chapters2 });
  } catch (error) {
    console.error("GET /subjects/:id/chapters error:", error);
    return res.status(500).json({ error: "Failed to load chapters." });
  }
});
subjectRouter.post("/subjects/:id/chapters", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid subject ID." });
    }
    const subject = await subjectRepository.findById(req.authUser.id, req.params.id);
    if (!subject) return res.status(404).json({ error: "Subject not found." });
    const parsed = chapterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid chapter data" });
    }
    const chapter = await chapterRepository.create(req.authUser.id, req.params.id, {
      ...parsed.data,
      targetDate: parsed.data.targetDate || null
    });
    return res.status(201).json({ chapter });
  } catch (error) {
    console.error("POST /subjects/:id/chapters error:", error);
    return res.status(500).json({ error: "Failed to create chapter." });
  }
});
subjectRouter.put("/subjects/:id/chapters/reorder", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid subject ID." });
    }
    const parsed = reorderChaptersSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid chapter order list." });
    }
    await chapterRepository.reorder(req.authUser.id, req.params.id, parsed.data.chapterIds);
    return res.json({ ok: true });
  } catch (error) {
    console.error("PUT /subjects/:id/chapters/reorder error:", error);
    return res.status(500).json({ error: "Failed to reorder chapters." });
  }
});
subjectRouter.put("/chapters/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid chapter ID." });
    }
    const parsed = chapterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid chapter data" });
    }
    const chapter = await chapterRepository.update(req.authUser.id, req.params.id, {
      ...parsed.data,
      targetDate: parsed.data.targetDate || null
    });
    if (!chapter) return res.status(404).json({ error: "Chapter not found." });
    return res.json({ chapter });
  } catch (error) {
    console.error("PUT /chapters/:id error:", error);
    return res.status(500).json({ error: "Failed to update chapter." });
  }
});
subjectRouter.patch("/chapters/:id/complete", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid chapter ID." });
    }
    const status = req.body?.status;
    if (!["not_started", "in_progress", "completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid chapter status." });
    }
    const chapter = await chapterRepository.toggleComplete(req.authUser.id, req.params.id, status);
    if (!chapter) return res.status(404).json({ error: "Chapter not found." });
    return res.json({ chapter });
  } catch (error) {
    console.error("PATCH /chapters/:id/complete error:", error);
    return res.status(500).json({ error: "Failed to update chapter status." });
  }
});
subjectRouter.delete("/chapters/:id", async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: "Invalid chapter ID." });
    }
    const ok = await chapterRepository.remove(req.authUser.id, req.params.id);
    if (!ok) return res.status(404).json({ error: "Chapter not found." });
    return res.json({ ok: true });
  } catch (error) {
    console.error("DELETE /chapters/:id error:", error);
    return res.status(500).json({ error: "Failed to delete chapter." });
  }
});

// src/server/app.ts
dotenv.config();
function buildAllowedOrigins() {
  const allowedOrigins = /* @__PURE__ */ new Set(["http://localhost:3000", "http://127.0.0.1:3000"]);
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : void 0,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : void 0
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      allowedOrigins.add(new URL(raw).origin);
    } catch {
    }
  }
  return allowedOrigins;
}
function createApiApp() {
  const app2 = express();
  app2.set("trust proxy", 1);
  app2.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false
    })
  );
  const allowedOrigins = buildAllowedOrigins();
  app2.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          const parsed = new URL(origin);
          if (allowedOrigins.has(parsed.origin) || parsed.hostname.endsWith(".run.app") || parsed.hostname.endsWith(".vercel.app")) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        return callback(null, false);
      },
      credentials: true
    })
  );
  app2.use(express.json({ limit: "1mb" }));
  app2.use(cookieParser());
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1e3,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many authentication attempts. Please wait a few minutes." }
  });
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1e3,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests. Please slow down briefly." }
  });
  app2.use("/api/auth", authLimiter);
  app2.use("/api", apiLimiter);
  app2.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "BoardMate", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app2.use("/api", authRouter);
  app2.use("/api", examRouter);
  app2.use("/api", eventRouter);
  app2.use("/api", subjectRouter);
  app2.use("/api", studyPlanRouter);
  app2.use("/api", analyticsRouter);
  app2.use("/api", calendarRouter);
  app2.use("/api", notificationRouter);
  app2.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app2.use((err, _req, res, _next) => {
    console.error("Unhandled server error:", err);
    res.status(500).json({ error: "An unexpected server error occurred." });
  });
  return app2;
}

// src/server/vercel.ts
var app = createApiApp();
var vercel_default = app;
export {
  vercel_default as default
};
