/**
 * Database types mirroring the Supabase PostgreSQL schema.
 * Every table has a corresponding TypeScript interface here.
 * Import from this file — never define ad-hoc shapes in components.
 */

export type AttemptLabel = 'nov_2026' | 'nov_2027'

export type SessionType =
  | 'concept_learning'
  | 'practice'
  | 'mock_analysis'
  | 'revision'
  | 'other'

export type TopicStatus =
  | 'not_started'
  | 'learning'
  | 'practicing'
  | 'revision'
  | 'confident'

export interface Profile {
  user_id: string
  display_name: string
  avatar_url: string | null
  target_percentile: number
  current_attempt: AttemptLabel
  daily_study_goal_minutes: number
  notification_onboarding_shown: boolean
  created_at: string
}

export interface Attempt {
  id: string
  user_id: string
  label: AttemptLabel
  exam_date: string
  is_active: boolean
  created_at: string
}

export interface Section {
  id: string
  name: string
}

export interface Topic {
  id: string
  section_id: string
  name: string
  description: string | null
}

export interface Subtopic {
  id: string
  topic_id: string
  name: string
}

export interface TopicProgress {
  id: string
  user_id: string
  attempt_id: string
  topic_id: string
  status: TopicStatus
  confidence_level: number
  last_studied_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface StudySession {
  id: string
  user_id: string
  attempt_id: string
  topic_id: string | null
  session_type: SessionType
  duration_minutes: number
  started_at: string
  ended_at: string
  source: string | null
  notes: string | null
  was_timed: boolean
  created_at: string
}

export interface MockTest {
  id: string
  user_id: string
  attempt_id: string
  test_name: string
  test_date: string
  test_provider: string | null
  overall_score: number | null
  overall_percentile: number | null
  total_questions_attempted: number
  total_questions_correct: number
  total_questions_wrong: number
  total_questions_skipped: number
  total_time_minutes: number
  notes: string | null
  created_at: string
}

export interface MockSectionScore {
  id: string
  mock_test_id: string
  section_id: string
  score: number | null
  percentile: number | null
  questions_attempted: number
  questions_correct: number
  questions_wrong: number
  questions_skipped: number
  time_spent_minutes: number
  accuracy_percentage: number | null
  created_at: string
}

export interface MockTopicScore {
  id: string
  mock_section_score_id: string
  topic_id: string
  questions_attempted: number
  questions_correct: number
  questions_wrong: number
  time_spent_minutes: number | null
  notes: string | null
  created_at: string
}

export interface StudyGroup {
  id: string
  name: string
  invite_code: string
  created_by: string
  created_at: string
}

export interface StudyGroupMember {
  id: string
  group_id: string
  user_id: string
  joined_at: string
  share_mock_scores: boolean
}

export interface DailyLog {
  id: string
  user_id: string
  log_date: string
  total_minutes_studied: number
  sessions_count: number
  created_at: string
}

export interface PushSubscription {
  id: string
  user_id: string
  endpoint: string
  p256dh_key: string
  auth_key: string
  created_at: string
  last_verified_at: string
}

export interface NotificationPreferences {
  id: string
  user_id: string
  daily_reminder_enabled: boolean
  daily_reminder_time: string
  streak_alerts_enabled: boolean
  weekly_summary_enabled: boolean
  mock_reminders_enabled: boolean
  created_at: string
  updated_at: string
}

export interface Nudge {
  id: string
  user_id: string
  attempt_id: string
  nudge_text: string
  generated_at: string
}

export interface WeeklyPlanBlock {
  id: string
  user_id: string
  attempt_id: string
  week_start_date: string
  day_of_week: number
  section_id: string | null
  topic_id: string | null
  session_type: SessionType
  planned_duration_minutes: number
  status: 'planned' | 'completed' | 'skipped'
  is_recurring: boolean
  recurrence_days: number[] | null
  created_at: string
  updated_at: string
}
