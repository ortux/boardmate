# BoardMate

**Plan Smart. Prepare Better. Score Higher.**

BoardMate is a full-stack board examination tracking and preparation platform built for **CBSE, ICSE, ISC, and State Board** students in **Classes 10 and 12**. It helps students track examination timetables, manage academic deadlines, organize syllabus chapters, follow deterministic daily study plans, and monitor preparation readiness—without requiring any external AI APIs.

> **Important Note for Testers & Reviewers:**
> The live backend server and PostgreSQL authentication/persistence are **fully working**, but because the hosted serverless backend and database can experience cold starts and high latency, **live mode may feel slow**.
> **Please use Offline / Demo Mode** (click **"Try Demo Mode"** on the landing or login page) to explore every feature instantaneously with zero server latency. Demo Mode persists all your changes locally in `localStorage` with a realistic sample CBSE Class 12 PCM workspace and supports one-click reset.

---

## Core Features

### 1. Live Examination Management & Countdowns
- **Full CRUD & Utilities**: Add, edit, duplicate, delete, search, sort, and filter board examinations by status (`upcoming`, `completed`, `postponed`, `cancelled`).
- **Live Second-by-Second Countdowns**: Accurate timezone-aware countdowns (`Days : Hours : Minutes : Seconds`) for every examination, handling exams happening today, multiple exams on the same day, missing timings, and past exams.
- **Editable Board Presets**: Starter schedules for **CBSE Class 10**, **CBSE Class 12 (PCM)**, **ICSE Class 10**, and **ISC Class 12 (Science)**. All presets are clearly labeled as editable sample schedules rather than official board dates.
- **Examination Details View**: Dedicated per-exam view displaying the live countdown, venue/notes editor, and linked syllabus chapter readiness.

### 2. Deterministic Study Planner (No External AI Required)
- **Smart Daily Study Plan**: Automatically builds a daily task list tailored to the student's configured daily study hours, prioritized using a deterministic scoring algorithm based on:
  - Nearest upcoming exam proximity
  - Overdue chapter target dates
  - Chapter priority (`high`, `medium`, `low`) and difficulty (`hard`, `medium`, `easy`)
  - Revision needs and past-year practice completion
- **Built-in Focus Session Timer**: Start, pause, resume, complete, skip, or reschedule tasks directly from Today's Study Plan, with active timer state saved locally across reloads.
- **Custom Study Blocks & History**: Add custom practice/sample-paper sessions and track completed task history.

### 3. Subjects, Chapters & Preparation Timeline
- **Subjects Hub**: Manage Class 10 / 12 subjects with subject codes, linked exams, chapter completion progress, and suggested next actions.
- **Chapter Manager**: Organize chapters per subject with difficulty, priority, estimated study hours, target completion dates, revision counters (`+Rev`), past-year practice toggles, study notes, and drag/arrow reordering.
- **Preparation Timeline**: Switch between a per-subject milestone timeline and a chronological deadline schedule highlighting overdue targets.

### 4. Important Academic Dates & Unified Calendar
- **Important Dates Tracker**: Track practical exams, admit card releases, pre-boards, internal assessments, project submissions, assignments, viva dates, and result declarations with reminders and completion toggles.
- **Calendar (Month, Week & Agenda Views)**: Unified view combining board examinations, practicals/academic events, and chapter target dates.
- **ICS Calendar Export**: Export your entire schedule or individual examinations as standard `.ics` files compatible with Google Calendar, Apple Calendar, and Outlook.

### 5. Analytics, Readiness Score & Smart Warnings
- **Transparent Readiness Estimate (0–100)**: Calculated per subject from chapter completion (45 pts), target deadline adherence (20 pts), revision count (20 pts), and practice completion (15 pts).
- **Interactive Charts**: Monochrome Recharts visualizations for completed vs. pending chapters, daily study hours (7-day trend), weekly study activity (4-week summary), active/longest study streaks, and overdue deadlines.
- **Smart Preparation Warnings**: Deterministic alerts for missed chapter targets, tight exam gaps, and workload-to-available-hours mismatches.

### 6. Notifications & Profile / Settings
- **Notifications Center**: In-app alerts for exam reminders, overdue chapters, upcoming academic dates, and study streaks, with optional browser push notification support and per-category preferences.
- **Student Onboarding & Profile**: Configure board, class (`10` or `12`), stream, school name, academic session, exam year, timezone, daily study hours, and preferred study time.
- **Monochrome Light & Dark Themes**: Clean black-and-white interface with pure SVG visuals, supporting Light, Dark, and System theme modes.

### 7. Hybrid Storage, Offline Resilience & Demo Mode
- **Live Authenticated Mode**: PostgreSQL (`pg`) is the permanent source of truth, backed by HTTP-only `Secure` cookies + in-memory JWT Bearer tokens, bcrypt password hashing, and optional Google Sign-In.
- **Offline Caching & Sync**: Local browser caching via `localStorage` speeds up initial loads, queues offline mutations when connectivity drops, and reconciles with server authority once back online—never storing credentials or tokens in `localStorage`.
- **Offline / Demo Mode**: Completely isolated browser-only workspace (`localStorage`) so anyone can test all 16 pages immediately without waiting on live server responses or creating an account.

---

## Application Pages

1. **Landing Page** (`/`) — Product overview with inline SVG schematic and instant Demo Mode entry
2. **Registration** (`/register`) — Email/password signup and Google Sign-In
3. **Login** (`/login`) — Account sign-in and one-click Demo Mode
4. **Onboarding** (`/onboarding`) — Board, class, stream, study hours, and starter preset setup
5. **Dashboard** (`/dashboard`) — Next exam countdown, KPI strip, today's plan summary, and smart warnings
6. **Examinations** (`/exams`) — Searchable, filterable, sortable exam table + preset loader + ICS export
7. **Examination Details** (`/exams/:id`) — Hero countdown, exam metadata editor, and linked chapters
8. **Important Dates** (`/important-dates`) — Practicals, admit cards, pre-boards, and submissions
9. **Subjects** (`/subjects`) — Subject overview cards with readiness scores and progress bars
10. **Chapter Manager** (`/chapters`) — Per-subject chapter tracking, revisions, practice, and ordering
11. **Preparation Timeline** (`/timeline`) — Visual per-subject timeline and chronological deadline view
12. **Today's Study Plan** (`/study-plan`) — Auto-generated daily plan, live session timer, and history
13. **Calendar** (`/calendar`) — Month, week, and upcoming agenda views with ICS export
14. **Analytics** (`/analytics`) — Study hours, chapter charts, readiness breakdown, streak, and overdue table
15. **Notifications** (`/notifications`) — Unread/all inbox, browser push toggle, and reminder preferences
16. **Profile & Settings** (`/settings`) — Academic profile editor, theme selector, cache & session controls

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, Framer Motion (`motion`), Sonner
- **Backend**: Node.js, Express.js, TypeScript, Zod, Helmet, Express Rate Limit, CORS, Cookie Parser
- **Database**: PostgreSQL 16+ via native `pg` (`node-postgres`) with parameterized queries inside dedicated repositories (`src/server/repositories/`)
- **Authentication**: Email/password (`bcryptjs` + JWT access & rotating refresh tokens in HTTP-only cookies) + Firebase Google Sign-In
- **Deployment**: Node.js (`server.ts`) and Vercel Serverless Functions (`api/index.mjs` bundled via `esbuild` + `vercel.json`)

---

## Project Structure

```text
├── api/
│   └── index.mjs                  # Pre-bundled ESM serverless handler for Vercel
├── database/
│   ├── migrations/
│   │   └── 001_initial_schema.sql # PostgreSQL schema (19 tables)
│   └── seeds/
│       └── 001_boards_and_presets.sql
├── src/
│   ├── components/                # AppShell, UI primitives, LiveCountdown
│   ├── context/                   # BoardMateContext (live + offline sync + demo state)
│   ├── db/                        # PostgreSQL pg Pool & Drizzle schema definition
│   ├── lib/                       # Planner engine, countdown, ICS export, presets, storage
│   ├── pages/                     # All 16 functional application pages
│   └── server/                    # Express app, routes, repositories, middleware, validators
├── server.ts                      # Local / Cloud Run Node + Express + Vite server
├── vercel.json                    # Vercel build output, /api/* and SPA rewrites
└── .env.example                   # Environment variable template
```

---

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your PostgreSQL connection string (`DATABASE_URL`) and JWT secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`).

3. **Initialize PostgreSQL schema**:
   Run the SQL migration and seed files against your PostgreSQL database:
   ```bash
   psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql
   psql "$DATABASE_URL" -f database/seeds/001_boards_and_presets.sql
   ```

4. **Start the development server** (runs on port `3000`):
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

---

## Deploying to Vercel

1. Connect the repository to Vercel (uses `vercel.json` with `npm run build` and `dist` output directory).
2. Add the following **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL` — PostgreSQL connection string (e.g., Neon, Supabase, or hosted Postgres with `001_initial_schema.sql` applied)
   - `JWT_SECRET` — Strong random string for signing access tokens
   - `JWT_REFRESH_SECRET` — Strong random string for signing refresh tokens
3. Redeploy and verify `/api/health` returns `200 OK`.
4. For the fastest evaluation without waiting on serverless cold starts, click **Try Demo Mode** directly from the homepage.
