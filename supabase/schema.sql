-- ============================================================
-- CATalyse — Supabase PostgreSQL Schema
-- Run this in the Supabase SQL Editor to set up all tables.
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  target_percentile integer not null default 99,
  current_attempt text not null default 'nov_2026' check (current_attempt in ('nov_2026', 'nov_2027')),
  daily_study_goal_minutes integer not null default 120,
  notification_onboarding_shown boolean not null default false,
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;
create policy "Users can view own profile" on profiles for select using (auth.uid() = user_id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = user_id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = user_id);

-- ============================================================
-- ATTEMPTS
-- ============================================================
create table if not exists attempts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (label in ('nov_2026', 'nov_2027')),
  exam_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table attempts enable row level security;
create policy "Users can manage own attempts" on attempts for all using (auth.uid() = user_id);

-- ============================================================
-- SYLLABUS REFERENCE DATA (sections, topics, subtopics)
-- These are shared across all users — no RLS restriction on SELECT.
-- ============================================================
create table if not exists sections (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique
);

create table if not exists topics (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid not null references sections(id) on delete cascade,
  name text not null,
  description text
);

create table if not exists subtopics (
  id uuid primary key default uuid_generate_v4(),
  topic_id uuid not null references topics(id) on delete cascade,
  name text not null
);

-- Public read access for syllabus data
alter table sections enable row level security;
alter table topics enable row level security;
alter table subtopics enable row level security;
create policy "Public read sections" on sections for select using (true);
create policy "Public read topics" on topics for select using (true);
create policy "Public read subtopics" on subtopics for select using (true);

-- ============================================================
-- TOPIC PROGRESS (per user, per attempt)
-- ============================================================
create table if not exists topic_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  topic_id uuid not null references topics(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started', 'learning', 'practicing', 'revision', 'confident')),
  confidence_level integer not null default 1 check (confidence_level between 1 and 5),
  last_studied_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, attempt_id, topic_id)
);
alter table topic_progress enable row level security;
create policy "Users can manage own topic progress" on topic_progress for all using (auth.uid() = user_id);

-- ============================================================
-- STUDY SESSIONS
-- ============================================================
create table if not exists study_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  topic_id uuid references topics(id) on delete set null,
  session_type text not null
    check (session_type in ('concept_learning', 'practice', 'mock_analysis', 'revision', 'other')),
  duration_minutes integer not null check (duration_minutes > 0),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  source text,
  notes text,
  was_timed boolean not null default true,
  created_at timestamptz not null default now()
);
alter table study_sessions enable row level security;
create policy "Users can manage own sessions" on study_sessions for all using (auth.uid() = user_id);

-- ============================================================
-- DAILY LOGS (denormalized summary for streak + heatmap)
-- ============================================================
create table if not exists daily_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  total_minutes_studied integer not null default 0,
  sessions_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);
alter table daily_logs enable row level security;
create policy "Users can manage own daily logs" on daily_logs for all using (auth.uid() = user_id);

-- Function to upsert daily log when a session is saved
create or replace function upsert_daily_log(
  p_user_id uuid,
  p_log_date date,
  p_minutes integer
) returns void language plpgsql security definer as $$
begin
  insert into daily_logs (user_id, log_date, total_minutes_studied, sessions_count)
  values (p_user_id, p_log_date, p_minutes, 1)
  on conflict (user_id, log_date) do update set
    total_minutes_studied = daily_logs.total_minutes_studied + p_minutes,
    sessions_count = daily_logs.sessions_count + 1;
end;
$$;

-- ============================================================
-- MOCK TESTS
-- ============================================================
create table if not exists mock_tests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  test_name text not null,
  test_date date not null,
  test_provider text,
  overall_score numeric(6,2),
  overall_percentile numeric(5,2),
  total_questions_attempted integer not null default 0,
  total_questions_correct integer not null default 0,
  total_questions_wrong integer not null default 0,
  total_questions_skipped integer not null default 0,
  total_time_minutes integer not null default 120,
  notes text,
  created_at timestamptz not null default now()
);
alter table mock_tests enable row level security;
create policy "Users can manage own mocks" on mock_tests for all using (auth.uid() = user_id);

create table if not exists mock_section_scores (
  id uuid primary key default uuid_generate_v4(),
  mock_test_id uuid not null references mock_tests(id) on delete cascade,
  section_id uuid not null references sections(id),
  score numeric(6,2),
  percentile numeric(5,2),
  questions_attempted integer not null default 0,
  questions_correct integer not null default 0,
  questions_wrong integer not null default 0,
  questions_skipped integer not null default 0,
  time_spent_minutes integer not null default 0,
  accuracy_percentage numeric(5,2),
  created_at timestamptz not null default now()
);
alter table mock_section_scores enable row level security;
create policy "Users can manage own section scores" on mock_section_scores
  for all using (
    auth.uid() = (select user_id from mock_tests where id = mock_test_id)
  );

create table if not exists mock_topic_scores (
  id uuid primary key default uuid_generate_v4(),
  mock_section_score_id uuid not null references mock_section_scores(id) on delete cascade,
  topic_id uuid not null references topics(id),
  questions_attempted integer not null default 0,
  questions_correct integer not null default 0,
  questions_wrong integer not null default 0,
  time_spent_minutes integer,
  notes text,
  created_at timestamptz not null default now()
);
alter table mock_topic_scores enable row level security;
create policy "Users can manage own topic scores" on mock_topic_scores
  for all using (
    auth.uid() = (
      select mt.user_id from mock_tests mt
      join mock_section_scores mss on mss.mock_test_id = mt.id
      where mss.id = mock_section_score_id
    )
  );

-- ============================================================
-- STUDY GROUPS
-- ============================================================
create table if not exists study_groups (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  invite_code text not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table study_groups enable row level security;
-- Note: "Group members can view group" policy is added AFTER study_group_members is created below.
create policy "Users can create groups" on study_groups for insert with check (auth.uid() = created_by);

create table if not exists study_group_members (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  share_mock_scores boolean not null default false,
  unique (group_id, user_id)
);
alter table study_group_members enable row level security;
create policy "Members can view group membership" on study_group_members
  for select using (
    group_id in (select group_id from study_group_members sgm where sgm.user_id = auth.uid())
  );
create policy "Users can manage own membership" on study_group_members
  for all using (auth.uid() = user_id);

-- Deferred policy: references study_group_members, so must come after that table exists.
create policy "Group members can view group" on study_groups
  for select using (
    id in (select group_id from study_group_members where user_id = auth.uid())
  );

-- ============================================================
-- PUSH NOTIFICATIONS
-- ============================================================
create table if not exists push_subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh_key text not null,
  auth_key text not null,
  created_at timestamptz not null default now(),
  last_verified_at timestamptz not null default now(),
  unique (user_id, endpoint)
);
alter table push_subscriptions enable row level security;
create policy "Users can manage own subscriptions" on push_subscriptions for all using (auth.uid() = user_id);

create table if not exists notification_preferences (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  daily_reminder_enabled boolean not null default true,
  daily_reminder_time time not null default '19:00',
  streak_alerts_enabled boolean not null default true,
  weekly_summary_enabled boolean not null default true,
  mock_reminders_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table notification_preferences enable row level security;
create policy "Users can manage own notification prefs" on notification_preferences for all using (auth.uid() = user_id);

-- ============================================================
-- AI NUDGES (cache)
-- ============================================================
create table if not exists nudges (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  nudge_text text not null,
  generated_at timestamptz not null default now()
);
alter table nudges enable row level security;
create policy "Users can manage own nudges" on nudges for all using (auth.uid() = user_id);

-- ============================================================
-- WEEKLY PLAN BLOCKS
-- ============================================================
create table if not exists weekly_plan_blocks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references attempts(id) on delete cascade,
  week_start_date date not null,
  day_of_week integer not null check (day_of_week between 0 and 6),
  section_id uuid references sections(id),
  topic_id uuid references topics(id),
  session_type text not null
    check (session_type in ('concept_learning', 'practice', 'mock_analysis', 'revision', 'other')),
  planned_duration_minutes integer not null default 60,
  status text not null default 'planned' check (status in ('planned', 'completed', 'skipped')),
  is_recurring boolean not null default false,
  recurrence_days integer[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table weekly_plan_blocks enable row level security;
create policy "Users can manage own plan blocks" on weekly_plan_blocks for all using (auth.uid() = user_id);

-- ============================================================
-- TRIGGER: auto-create profile + attempts + notification prefs on signup
-- ============================================================
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  -- Profile
  insert into profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));

  -- CAT 2026 attempt
  insert into attempts (user_id, label, exam_date, is_active)
  values (new.id, 'nov_2026', '2026-11-22', true);

  -- CAT 2027 attempt
  insert into attempts (user_id, label, exam_date, is_active)
  values (new.id, 'nov_2027', '2027-11-21', false);

  -- Notification preferences (default all on)
  insert into notification_preferences (user_id)
  values (new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
