/** Study-related business logic constants. */

export const DEFAULT_DAILY_GOAL_MINUTES = 120
export const DEFAULT_TARGET_PERCENTILE = 99

/** Days without study before a topic is flagged as neglected. */
export const NEGLECTED_TOPIC_THRESHOLD_DAYS = 14

/** Days without a mock before a reminder notification fires. */
export const MOCK_REMINDER_THRESHOLD_DAYS = 14

/** How long (hours) to cache the AI nudge before regenerating. */
export const AI_NUDGE_CACHE_HOURS = 24

/** Max number of members in a study group. */
export const MAX_STUDY_GROUP_SIZE = 5

/** Length of the study group invite code (alphanumeric). */
export const INVITE_CODE_LENGTH = 6

/** Confidence level range for topic self-assessment. */
export const MIN_CONFIDENCE_LEVEL = 1
export const MAX_CONFIDENCE_LEVEL = 5

/** Days to look back for recent sessions when generating nudge. */
export const NUDGE_SESSION_LOOKBACK_DAYS = 7

/** Number of recent mocks to include in nudge context. */
export const NUDGE_RECENT_MOCK_COUNT = 3

/** IST timezone identifier for date display. */
export const IST_TIMEZONE = 'Asia/Kolkata'
