import { describe, expect, it } from 'vitest'
import { recordFinishedTimed } from '../src/quiz/mistakes.ts'
import {
  checkAnswer,
  finishTimed,
  getResults,
  goNext,
  moveTo,
  selectOption,
  spendTime,
  startSession,
} from '../src/quiz/session.ts'
import { formatClock, formatDuration } from '../src/quiz/time.ts'
import { fakeQuestion } from './helpers.ts'

const ids = ['q1', 'q2', 'q3']
const bank = new Map(ids.map((id) => [id, fakeQuestion(id)]))
const start = () => startSession(ids, 'timed')

describe('the timer', () => {
  it('allows 108 seconds per question, and none in other modes', () => {
    expect(start().remainingMs).toBe(3 * 108_000)
    expect(startSession(ids).remainingMs).toBeNull()
  })

  it('counts down and finishes at zero, never below', () => {
    const almost = spendTime(start(), 3 * 108_000 - 1)
    expect(almost).toMatchObject({ remainingMs: 1, finished: false })
    expect(spendTime(almost, 5000)).toMatchObject({ remainingMs: 0, finished: true })
  })

  it('never adds time, runs after the end or affects other modes', () => {
    expect(spendTime(start(), -5000).remainingMs).toBe(3 * 108_000)
    const finished = finishTimed(start())
    expect(spendTime(finished, 1000)).toBe(finished)
    const practice = startSession(ids)
    expect(spendTime(practice, 1000)).toBe(practice)
  })

  it('is shown in minutes and seconds', () => {
    expect([540_000, 65_000, 59_001, 1, 0].map(formatClock)).toEqual([
      '9:00',
      '1:05',
      '1:00',
      '0:01',
      '0:00',
    ])
    expect([540_000, 108_000, 30_000].map(formatDuration)).toEqual([
      '9 min',
      '1 min 48 sec',
      '30 sec',
    ])
  })
})

describe('answering a timed quiz', () => {
  it('saves each tap and lets you go back and change it', () => {
    let session = selectOption(start(), 'B')
    expect(session.answers).toEqual({ q1: 'B' })
    session = moveTo(selectOption(moveTo(session, 2), 'A'), 0)
    session = selectOption(session, 'A')
    expect(session).toMatchObject({ answers: { q1: 'A', q3: 'A' }, position: 0 })
  })

  it('stays within the quiz and ignores the Practice buttons', () => {
    const session = selectOption(start(), 'A')
    expect(moveTo(session, -1)).toBe(session)
    expect(moveTo(session, 3)).toBe(session)
    expect(checkAnswer(session)).toBe(session)
    expect(goNext(session)).toBe(session)
  })

  it('locks answers once finished', () => {
    const finished = finishTimed(selectOption(start(), 'A'))
    expect(selectOption(finished, 'B')).toBe(finished)
    expect(moveTo(finished, 1)).toBe(finished)
  })
})

describe('marking a timed quiz', () => {
  const answered = selectOption(moveTo(selectOption(start(), 'A'), 1), 'B')

  it('counts blanks as wrong when time runs out', () => {
    const finished = spendTime(answered, 9_999_999)
    expect(getResults(finished, bank)).toMatchObject({ correct: 1, total: 3, wrongIds: ['q2', 'q3'] })
  })

  it('updates Mistakes once, only when it finishes', () => {
    const before = { q1: 1 }
    expect(recordFinishedTimed(start(), answered, before, bank)).toBe(before)
    const finished = finishTimed(answered)
    const after = recordFinishedTimed(answered, finished, before, bank)
    expect(after).toEqual({ q2: 0, q3: 0 })
    expect(recordFinishedTimed(finished, finished, after, bank)).toBe(after)
  })
})
