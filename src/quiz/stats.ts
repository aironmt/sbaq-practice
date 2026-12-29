// Counts practice on this device only. Nothing is sent unless the user chooses to share it.
import type { Session } from './session.ts'

export interface Stats {
  /** Dates practised, such as "2027-01-31", each listed once. */
  days: string[]
  /** Questions answered and marked, including repeats. */
  answered: number
}

/** The date where the user is, not in UTC. */
export function localDate(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Timed answers can still change, so they count only once the quiz has finished. */
function markedCount(session: Session): number {
  if (session.mode === 'timed' && !session.finished) return 0
  return Object.keys(session.answers).length
}

export function recordActivity(
  before: Session,
  after: Session,
  stats: Stats,
  today = localDate(),
): Stats {
  const newAnswers = markedCount(after) - markedCount(before)
  if (newAnswers <= 0) return stats
  return {
    days: stats.days.includes(today) ? stats.days : [...stats.days, today],
    answered: stats.answered + newAnswers,
  }
}

export function describeStats({ days, answered }: Stats): string {
  const dayText = `${days.length} ${days.length === 1 ? 'day' : 'days'}`
  const questionText = `${answered} ${answered === 1 ? 'question' : 'questions'}`
  return `practised on ${dayText} and answered ${questionText}`
}
