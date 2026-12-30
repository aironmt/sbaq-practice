// The user's own settings, kept on this device with their progress.
import { localDate } from './quiz/stats.ts'

export type Theme = 'system' | 'light' | 'dark'
export type TextSize = 'normal' | 'large' | 'largest'

export interface Settings {
  theme: Theme
  textSize: TextSize
  /** Extra time in timed quizzes, as a percentage. */
  extraTime: number
  /** Such as "2027-05-14", or null if not set. */
  examDate: string | null
}

export const MAX_EXTRA_TIME = 100
export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  textSize: 'normal',
  extraTime: 0,
  examDate: null,
}

// Percentages build on the phone's own text size instead of replacing it.
const TEXT_SCALE: Record<TextSize, string> = { normal: '', large: '115%', largest: '130%' }
const BAR_COLOURS = { light: '#f6f7f5', dark: '#121715' }

export function isExtraTime(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= MAX_EXTRA_TIME
}

/** True for a real calendar date from 2000 onwards, so 31 February is refused. */
export function isExamDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^2\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Whole days from today to the exam. Negative once it has passed. */
export function daysUntil(examDate: string, today = localDate()): number {
  return Math.round((Date.parse(examDate) - Date.parse(today)) / 86_400_000)
}

export function describeCountdown(days: number): string {
  if (days < 0) return 'Your exam date has passed'
  if (days === 0) return 'Your exam is today'
  if (days === 1) return 'Your exam is tomorrow'
  return `${days} days until your exam`
}

/** Applies the colours and text size to the whole page. */
export function applySettings({ theme, textSize }: Settings) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.fontSize = TEXT_SCALE[textSize]
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const systemTheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = BAR_COLOURS[theme === 'system' ? systemTheme : theme]
  }
}
