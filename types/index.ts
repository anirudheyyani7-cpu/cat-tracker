/** Re-export all types from a single entry point. */
export * from './database'

import type { Topic, TopicProgress, MockTest, MockSectionScore, SessionType } from './database'

/** UI-specific types that don't map 1:1 to DB rows. */

export interface SectionWithTopics {
  id: string
  name: string
  topics: TopicWithProgress[]
}

export interface TopicWithProgress extends Topic {
  progress: TopicProgress | null
  total_minutes_studied: number
  last_studied_at: string | null
}

export interface DashboardStats {
  today_minutes: number
  daily_goal_minutes: number
  current_streak: number
  longest_streak: number
  week_minutes_by_day: number[]
  weekly_target_minutes: number
}

export interface MockWithSections extends MockTest {
  section_scores: MockSectionScore[]
}

export interface GroupMemberStats {
  user_id: string
  display_name: string
  avatar_url: string | null
  weekly_hours: number
  current_streak: number
  last_mock_score: number | null
  share_mock_scores: boolean
}

export interface TimerState {
  mode: 'pomodoro' | 'stopwatch'
  phase: 'work' | 'short_break' | 'long_break' | 'idle'
  seconds_remaining: number
  is_running: boolean
  pomodoro_count: number
  session_topic_id: string | null
  session_section_id: string | null
  session_type: SessionType
  session_source: string
  started_at: string | null
}
