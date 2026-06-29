/** App navigation routes and labels. */

export const NAV_ROUTES = {
  DASHBOARD: '/dashboard',
  TIMER: '/timer',
  SYLLABUS: '/syllabus',
  MOCKS: '/mocks',
  MOCKS_TRENDS: '/mocks/trends',
  ANALYTICS: '/analytics',
  PLAN: '/plan',
  GROUP: '/group',
  SETTINGS: '/settings',
  LOGIN: '/login',
  SIGNUP: '/signup',
} as const

export type NavRoute = (typeof NAV_ROUTES)[keyof typeof NAV_ROUTES]
