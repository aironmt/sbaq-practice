import { describe, expect, it } from 'vitest'
import { checkAnswer, finishTimed, goNext, selectOption, startSession } from '../src/quiz/session.ts'
import { describeStats, localDate, recordActivity } from '../src/quiz/stats.ts'
import { reportLink } from '../src/report.ts'

const none = { days: [], answered: 0 }

describe('practice stats', () => {
  const selected = selectOption(startSession(['q1', 'q2']), 'A')
  const checked = checkAnswer(selected)

  it('counts an answer when it is checked, not when it is tapped', () => {
    expect(recordActivity(startSession(['q1', 'q2']), selected, none, '2027-01-31')).toBe(none)
    const stats = recordActivity(selected, checked, none, '2027-01-31')
    expect(stats).toEqual({ days: ['2027-01-31'], answered: 1 })
    expect(recordActivity(checked, goNext(checked), stats, '2027-02-01')).toBe(stats)
  })

  it('counts each day once', () => {
    const first = recordActivity(selected, checked, none, '2027-01-31')
    const sameDay = recordActivity(selected, checked, first, '2027-01-31')
    const nextDay = recordActivity(selected, checked, sameDay, '2027-02-01')
    expect(nextDay).toEqual({ days: ['2027-01-31', '2027-02-01'], answered: 3 })
  })

  it('counts a timed quiz when it finishes, leaving out blanks', () => {
    const start = startSession(['q1', 'q2'], 'timed')
    const answered = selectOption(start, 'A')
    expect(recordActivity(start, answered, none, '2027-01-31')).toBe(none)
    expect(recordActivity(answered, finishTimed(answered), none, '2027-01-31').answered).toBe(1)
    expect(recordActivity(start, finishTimed(start), none, '2027-01-31')).toBe(none)
  })

  it('uses the local date and plain wording', () => {
    expect(localDate(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05')
    expect(localDate(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05')
    expect(describeStats({ days: ['2027-01-05'], answered: 1 })).toBe(
      'practised on 1 day and answered 1 question',
    )
    expect(describeStats({ days: ['2027-01-05', '2027-01-06'], answered: 9 })).toBe(
      'practised on 2 days and answered 9 questions',
    )
  })
})

describe('reporting a problem', () => {
  it('fills in the address and question ID', () => {
    const link = new URL(reportLink('someone@example.com', 'contract-001'))
    expect(link.protocol).toBe('mailto:')
    expect(link.pathname).toBe('someone@example.com')
    expect(link.searchParams.get('subject')).toBe('Problem with question contract-001')
    expect(link.searchParams.get('body')).toContain('Question ID: contract-001')
  })
})
