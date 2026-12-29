// The Mistakes list: questions answered wrongly and not yet put right.
import type { Question } from '../questions/types.ts'
import { checkAnswer, currentId, type Session, type SessionMode } from './session.ts'

/** Question id -> correct answers in a row since the last wrong one. */
export type Mistakes = Record<string, number>

export const CORRECT_TO_CLEAR = 2

export function recordAnswer(
  mistakes: Mistakes,
  id: string,
  correct: boolean,
  mode: SessionMode,
): Mistakes {
  if (!correct) return { ...mistakes, [id]: 0 }

  const streak = mistakes[id]
  // Final Two is a 50/50 choice, so a right answer there doesn't count towards clearing.
  if (streak === undefined || mode === 'finalTwo') return mistakes
  if (streak + 1 < CORRECT_TO_CLEAR) return { ...mistakes, [id]: streak + 1 }

  const { [id]: _cleared, ...rest } = mistakes
  return rest
}

/** A timed quiz is marked all at once, at the moment it finishes. Blanks count as wrong. */
export function recordFinishedTimed(
  before: Session,
  after: Session,
  mistakes: Mistakes,
  bank: ReadonlyMap<string, Question>,
): Mistakes {
  if (after.mode !== 'timed' || before.finished || !after.finished) return mistakes
  return after.questionIds.reduce((updated, id) => {
    const correct = after.answers[id] === bank.get(id)?.correctOption
    return recordAnswer(updated, id, correct, after.mode)
  }, mistakes)
}

/** Checks the current answer and updates Mistakes together, so they are saved in one go. */
export function checkAndRecord(
  session: Session,
  mistakes: Mistakes,
  bank: ReadonlyMap<string, Question>,
): { session: Session; mistakes: Mistakes } {
  const checked = checkAnswer(session)
  if (checked === session) return { session, mistakes }
  const id = currentId(session)
  const correct = checked.answers[id] === bank.get(id)?.correctOption
  return { session: checked, mistakes: recordAnswer(mistakes, id, correct, session.mode) }
}
