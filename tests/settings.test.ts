import { describe, expect, it } from 'vitest'
import { readPage, setupLink } from '../src/pages.ts'
import { startSession, timeAllowed } from '../src/quiz/session.ts'
import { feedbackLink } from '../src/report.ts'
import { daysUntil, describeCountdown, isExamDate, isExtraTime } from '../src/settings.ts'

describe('the exam countdown', () => {
  it('counts whole days, including across a clock change and a leap day', () => {
    expect(daysUntil('2027-03-29', '2027-03-27')).toBe(2)
    expect(daysUntil('2028-03-01', '2028-02-28')).toBe(2)
    expect(daysUntil('2027-01-31', '2027-01-31')).toBe(0)
  })

  it('uses plain wording', () => {
    expect([-1, 0, 1, 40].map(describeCountdown)).toEqual([
      'Your exam date has passed',
      'Your exam is today',
      'Your exam is tomorrow',
      '40 days until your exam',
    ])
  })

  it('accepts only complete, real dates', () => {
    const dates = ['2027-05-14', '2028-02-29', '2027-02-29', '2027-13-01', '0002-05-14', '', null]
    expect(dates.map(isExamDate)).toEqual([true, true, false, false, false, false, false])
  })
})

describe('extra time', () => {
  it('is added to timed quizzes only', () => {
    expect(timeAllowed(30)).toBe(54 * 60_000)
    expect(timeAllowed(30, 25)).toBe(67.5 * 60_000)
    expect(startSession(['q1'], 'timed', 50)).toMatchObject({ remainingMs: 162_000, extraTime: 50 })
    expect(startSession(['q1'], 'practice', 50)).toMatchObject({ remainingMs: null, extraTime: 0 })
  })

  it('must be a whole number from 0 to 100', () => {
    expect([0, 33, 100, -1, 101, 12.5, NaN, '25'].map(isExtraTime)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ])
  })
})

describe('pages', () => {
  const modules = ['Contract law', 'Tort']

  it('opens each page, and Home for anything unknown', () => {
    expect(readPage('#menu', modules)).toEqual({ name: 'menu' })
    expect(readPage('#settings', modules)).toEqual({ name: 'settings' })
    expect(readPage(setupLink(null), modules)).toEqual({ name: 'setup', module: null })
    expect(readPage(setupLink('Contract law'), modules)).toEqual({
      name: 'setup',
      module: 'Contract law',
    })
    for (const hash of ['', '#', '#quiz/Removed', '#%']) {
      expect(readPage(hash, modules)).toEqual({ name: 'home' })
    }
  })

  it('fills in the address for feedback', () => {
    expect(new URL(feedbackLink('someone@example.com')).pathname).toBe('someone@example.com')
  })
})
