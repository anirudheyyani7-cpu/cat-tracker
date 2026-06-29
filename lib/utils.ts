/** Shared utility functions used across the application. */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, differenceInDays } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import { IST_TIMEZONE } from '@/constants/study'

/** Merge Tailwind class names, resolving conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Convert a UTC date string/Date to IST for display. */
export function toIST(date: string | Date): Date {
  return toZonedTime(new Date(date), IST_TIMEZONE)
}

/** Format a date in IST for display. */
export function formatIST(date: string | Date, formatStr = 'dd MMM yyyy'): string {
  return format(toIST(date), formatStr)
}

/** Format minutes as "Xh Ym" (e.g., "1h 30m" or "45m"). */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Format seconds as "MM:SS". */
export function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Return days remaining until a target date. */
export function daysUntil(targetDate: string): number {
  return differenceInDays(new Date(targetDate), new Date())
}

/** Return "X weeks, Y days" from a number of total days. */
export function formatCountdown(days: number): string {
  if (days <= 0) return 'Exam day!'
  const weeks = Math.floor(days / 7)
  const remainingDays = days % 7
  if (weeks === 0) return `${remainingDays} day${remainingDays !== 1 ? 's' : ''}`
  if (remainingDays === 0) return `${weeks} week${weeks !== 1 ? 's' : ''}`
  return `${weeks} week${weeks !== 1 ? 's' : ''}, ${remainingDays} day${remainingDays !== 1 ? 's' : ''}`
}

/** Generate a random alphanumeric string of given length for invite codes. */
export function generateInviteCode(length: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

/** Clamp a number between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Calculate accuracy percentage, returning 0 if denominator is 0. */
export function calcAccuracy(correct: number, attempted: number): number {
  if (attempted === 0) return 0
  return Math.round((correct / attempted) * 100)
}

/** Get today's date string in YYYY-MM-DD format (UTC). */
export function todayUTC(): string {
  return new Date().toISOString().split('T')[0]
}

/** Get the Monday of the current week (ISO week). */
export function weekStartDate(date = new Date()): string {
  const d = new Date(date)
  const day = d.getUTCDay()
  const diff = (day === 0 ? -6 : 1) - day
  d.setUTCDate(d.getUTCDate() + diff)
  return d.toISOString().split('T')[0]
}

/** Relative time label (e.g., "3 days ago"). */
export function relativeTime(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}
