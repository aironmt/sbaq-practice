import { describe, expect, it } from 'vitest'
import { checkAndRecord, recordAnswer } from '../src/quiz/mistakes.ts'
import { selectOption, startSession } from '../src/quiz/session.ts'
import { fakeQuestion } from './helpers.ts'

const bank = new Map([['q1', fakeQuestion('q1')]])

describe('the mistakes list', () => {
  it('adds a wrong answer from either mode', () => {
    expect(recordAnswer({}, 'q1', false, 'practice')).toEqual({ q1: 0 })
    expect(recordAnswer({}, 'q1', false, 'finalTwo')).toEqual({ q1: 0 })
  })

  it('does not add a question answered correctly', () => {
    expect(recordAnswer({}, 'q1', true, 'practice')).toEqual({})
  })

  it('removes a question after two correct answers in a row', () => {
    const once = recordAnswer({ q1: 0, q2: 0 }, 'q1', true, 'practice')
    expect(once).toEqual({ q1: 1, q2: 0 })
    expect(recordAnswer(once, 'q1', true, 'practice')).toEqual({ q2: 0 })
  })

  it('starts the count again after a wrong answer', () => {
    let mistakes = recordAnswer({ q1: 1 }, 'q1', false, 'practice')
    expect(mistakes).toEqual({ q1: 0 })
    mistakes = recordAnswer(mistakes, 'q1', true, 'practice')
    expect(mistakes).toEqual({ q1: 1 })
  })

  it('ignores correct Final Two answers but counts wrong ones', () => {
    expect(recordAnswer({ q1: 1 }, 'q1', true, 'finalTwo')).toEqual({ q1: 1 })
    expect(recordAnswer({ q1: 1 }, 'q1', false, 'finalTwo')).toEqual({ q1: 0 })
  })

  it('counts each checked answer only once', () => {
    const selected = selectOption(startSession(['q1']), 'A')
    const first = checkAndRecord(selected, { q1: 0 }, bank)
    expect(first.mistakes).toEqual({ q1: 1 })
    expect(checkAndRecord(first.session, first.mistakes, bank).mistakes).toEqual({ q1: 1 })
  })

  it('changes nothing if no option is selected', () => {
    const session = startSession(['q1'])
    expect(checkAndRecord(session, {}, bank)).toEqual({ session, mistakes: {} })
  })

  it('uses the mode of the quiz being played', () => {
    const session = selectOption(startSession(['q1'], 'finalTwo'), 'A')
    expect(checkAndRecord(session, { q1: 1 }, bank).mistakes).toEqual({ q1: 1 })
  })
})
