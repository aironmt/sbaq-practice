// The rules of a quiz. Nothing here touches the screen or storage, so it is easy to test.
import type { OptionLetter, Question } from '../questions/types.ts'
import { topicKey } from './pick.ts'

/**
 * practice: all five options, explained after each answer.
 * finalTwo: only the right option and the closest wrong one.
 * timed: all five options against the clock, explained at the end.
 */
export type SessionMode = 'practice' | 'finalTwo' | 'timed'

export const MS_PER_QUESTION = 108_000

export interface Session {
  mode: SessionMode
  /** Each id appears once, so a question can never repeat within a session. */
  questionIds: string[]
  /** Checked answers only, except in a timed quiz, where every tap counts until the end. */
  answers: Record<string, OptionLetter>
  /** The option tapped on the current question but not yet checked. */
  selected: OptionLetter | null
  position: number
  finished: boolean
  /** Time left in a timed quiz. Null in the other modes. */
  remainingMs: number | null
  /** Extra time given when the quiz started, as a percentage. */
  extraTime: number
}

export interface TopicScore {
  key: string
  topic: string
  correct: number
  total: number
}

export interface Results {
  correct: number
  total: number
  wrongIds: string[]
  topics: TopicScore[]
}

export function timeAllowed(questionCount: number, extraTime = 0): number {
  return Math.round((questionCount * MS_PER_QUESTION * (100 + extraTime)) / 100)
}

export function startSession(
  questionIds: string[],
  mode: SessionMode = 'practice',
  extraTime = 0,
): Session {
  const unique = [...new Set(questionIds)]
  if (unique.length === 0) throw new Error('A quiz needs at least one question')
  return {
    mode,
    questionIds: unique,
    answers: {},
    selected: null,
    position: 0,
    finished: false,
    remainingMs: mode === 'timed' ? timeAllowed(unique.length, extraTime) : null,
    extraTime: mode === 'timed' ? extraTime : 0,
  }
}

export function currentId(session: Session): string {
  return session.questionIds[session.position]!
}

export function isChecked(session: Session): boolean {
  return session.answers[currentId(session)] !== undefined
}

export function selectOption(session: Session, letter: OptionLetter): Session {
  if (session.finished) return session
  if (session.mode === 'timed') {
    return { ...session, answers: { ...session.answers, [currentId(session)]: letter } }
  }
  if (isChecked(session)) return session
  return { ...session, selected: letter }
}

export function checkAnswer(session: Session): Session {
  if (session.finished || isChecked(session) || session.selected === null) return session
  return {
    ...session,
    answers: { ...session.answers, [currentId(session)]: session.selected },
    selected: null,
  }
}

export function goNext(session: Session): Session {
  if (session.mode === 'timed' || session.finished || !isChecked(session)) return session
  if (session.position === session.questionIds.length - 1) return { ...session, finished: true }
  return { ...session, position: session.position + 1 }
}

/** A timed quiz lets you move freely between questions. */
export function moveTo(session: Session, position: number): Session {
  if (session.mode !== 'timed' || session.finished) return session
  if (session.questionIds[position] === undefined) return session
  return { ...session, position }
}

export function finishTimed(session: Session): Session {
  if (session.mode !== 'timed' || session.finished) return session
  return { ...session, finished: true }
}

/** Takes time off the clock, and finishes the quiz when none is left. */
export function spendTime(session: Session, elapsedMs: number): Session {
  if (session.remainingMs === null || session.finished) return session
  const remainingMs = Math.max(0, session.remainingMs - Math.max(0, elapsedMs))
  return { ...session, remainingMs, finished: remainingMs === 0 }
}

/** Unanswered questions count as wrong. */
export function getResults(session: Session, bank: ReadonlyMap<string, Question>): Results {
  const wrongIds: string[] = []
  const topics = new Map<string, TopicScore>()
  let correct = 0
  let total = 0

  for (const id of session.questionIds) {
    const question = bank.get(id)
    if (!question) continue
    const key = topicKey(question)
    const score = topics.get(key) ?? { key, topic: question.topic, correct: 0, total: 0 }
    topics.set(key, score)
    total += 1
    score.total += 1
    if (session.answers[id] === question.correctOption) {
      correct += 1
      score.correct += 1
    } else {
      wrongIds.push(id)
    }
  }
  return { correct, total, wrongIds, topics: [...topics.values()] }
}
