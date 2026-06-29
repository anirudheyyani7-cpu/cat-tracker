# CATalyse — CAT Exam Preparation Tracker

A production-ready, mobile-first web application for tracking CAT (Common Admission Test) preparation across two attempts: **November 2026** and **November 2027**. Targets 99+ percentile aspirants who are full-time working professionals with limited daily study time.

---

## Features

| Feature | Description |
|---|---|
| **Study Timer** | Pomodoro (25/5/15 min) and Stopwatch modes. Timer persists across navigation. Auto-logs sessions. |
| **Syllabus Tracker** | Full CAT topic tree (VARC, DILR, QA) with status badges, confidence stars, and notes. |
| **Mock Analytics** | Multi-step mock test logging, detail view with charts, and trend analysis with weak topic detection. |
| **Study Analytics** | 16-week heatmap calendar, time distribution charts, day-of-week analysis, streak stats. |
| **Study Plan** | Weekly planner with Mon–Sun time blocks and adherence tracking. |
| **Study Group** | Create/join groups (max 5) via 6-character invite code. Real-time weekly leaderboard. |
| **AI Nudge** | Daily coaching suggestion from Claude (cached 24h). Analyzes neglected topics, section imbalance, and mock trends. |
| **iOS Push Notifications** | Full Web Push via VAPID keys. Configurable daily reminders, streak alerts, weekly summaries. |
| **PWA** | Installable to home screen. Offline support for dashboard shell and timer page. |
| **Dark Mode** | Dark by default. Light mode toggle persists in localStorage. |

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL, Auth, RLS, Realtime)
- **AI:** Anthropic Claude API (`claude-sonnet-4-6`)
- **Charts:** Recharts
- **Icons:** Lucide React (no emojis in the UI)
- **Push:** web-push (VAPID), Vercel Cron
- **Hosting:** Vercel

---

## Local Setup

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project
- An [Anthropic API key](https://console.anthropic.com)
- VAPID keys (see below)

### 1. Clone and install

```bash
git clone <repo-url>
cd cat-tracker
npm install
```

### 2. Environment variables

Copy the example file and fill in your values:

```bash
cp .env.local.example .env.local
```

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API |
| `ANTHROPIC_API_KEY` | console.anthropic.com |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Run `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Same command as above |
| `VAPID_SUBJECT` | `mailto:your@email.com` |
| `CRON_SECRET` | Any random string you generate |
| `NEXT_PUBLIC_APP_URL` | Your Vercel deployment URL |

### 3. Set up the Supabase database

Run these in the Supabase SQL Editor (in order):

```sql
-- 1. Schema (tables, RLS, trigger)
-- Copy and run: supabase/schema.sql

-- 2. Seed data (CAT syllabus)
-- Copy and run: supabase/seed.sql
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up with email or Google.

---

## Folder Structure

```
cat-tracker/
├── app/
│   ├── (auth)/            # Login and signup pages (no nav)
│   ├── (app)/             # All authenticated pages (with nav)
│   │   ├── dashboard/     # Main dashboard
│   │   ├── timer/         # Study timer
│   │   ├── syllabus/      # Topic tracker
│   │   ├── mocks/         # Mock tests (list, new, [id], trends)
│   │   ├── analytics/     # Heatmap and charts
│   │   ├── plan/          # Weekly planner
│   │   ├── group/         # Study group
│   │   └── settings/      # Profile, goals, notifications
│   └── api/
│       ├── nudge/         # AI coaching nudge (Claude API)
│       └── push/          # Push notification endpoints
├── components/
│   ├── ui/                # Primitive UI components (Button, Card, etc.)
│   └── features/          # Domain-specific components
│       ├── dashboard/
│       ├── timer/
│       ├── syllabus/
│       └── shared/        # BottomNav, SidebarNav, AttemptProvider
├── hooks/                 # useAttempt, useTimer, useStudyStreak, usePushNotifications
├── lib/supabase/          # Browser, server, and admin Supabase clients
├── types/                 # All TypeScript interfaces (DB + UI)
├── constants/             # Named constants (no magic numbers in components)
├── supabase/
│   ├── schema.sql         # Full DB schema + RLS + trigger
│   └── seed.sql           # CAT syllabus seed data
├── public/
│   ├── manifest.json      # PWA manifest
│   ├── sw.js              # Service worker
│   └── icons/             # App icons (192x192, 512x512)
├── proxy.ts               # Next.js 16 proxy (auth + session refresh)
└── vercel.json            # Cron jobs for push notifications
```

---

## Deployment

1. Push code to GitHub
2. Connect repo to [Vercel](https://vercel.com)
3. Add all environment variables in Vercel project settings
4. Deploy — Vercel auto-detects Next.js 16
5. Vercel Cron runs daily at 7:30 PM IST (`vercel.json` already configured)

### iOS PWA Push Notifications

1. Generate VAPID keys: `npx web-push generate-vapid-keys`
2. Add to Vercel environment variables
3. User installs app: Safari → Share → Add to Home Screen
4. Open from home screen → Settings → Enable Notifications
5. Permission is triggered by user tap (required by iOS 16.4+)

---

## Key Design Decisions

- **No Redux** — React hooks + Supabase Realtime. Simple and auditable.
- **Attempt isolation** — Every query filters by `attempt_id` via `AttemptContext`. All views update atomically when the user switches between CAT 2026 and 2027.
- **Timer persistence** — Timer state saved to localStorage every 5 seconds. Navigating away mid-session does not lose data.
- **Daily logs denormalization** — `daily_logs` is a computed summary updated via Postgres RPC on each session save. Makes streak and heatmap O(1).
- **AI nudge caching** — Claude called at most once per user per 24 hours. Result cached in `nudges` table.
- **No emojis** — All visual indicators use Lucide React icons for cross-platform consistency.
- **Dark mode default** — Most CAT prep happens late at night.
