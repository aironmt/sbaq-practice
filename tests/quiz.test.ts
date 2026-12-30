import { describe, expect, it } from 'vitest'
import type { OptionLetter } from '../src/questions/types.ts'
import { getModules, getTopics, pickQuestionIds, topicKey } from '../src/quiz/pick.ts'
import {
  checkAnswer,
  getResults,
  goNext,
  selectOption,
  startSession,
  type Session,
} from '../src/quiz/session.ts'
import { fakeQuestion } from './helpers.ts'

const bank = [
  fakeQuestion('q1', 'Terms'),
  fakeQuestion('q2', 'Terms'),
  fakeQuestion('q3', 'Remedies'),
]
const byId = new Map(bank.map((question) => [question.id, question]))

function answer(session: Session, letter: OptionLetter) {
  return goNext(checkAnswer(selectOption(session, letter)))
}

describe('choosing questions', () => {
  it('never repeats a question, even if the bank lists it twice', () => {
    const ids = pickQuestionIds([...bank, ...bank], null, 50)
    expect([...ids].sort()).toEqual(['q1', 'q2', 'q3'])
    expect(startSession(['q1', 'q1', 'q2']).questionIds).toEqual(['q1', 'q2'])
  })

  it('keeps to the chosen topic and number', () => {
    expect(pickQuestionIds(bank, topicKey(bank[0]!), 5).sort()).toEqual(['q1', 'q2'])
    expect(pickQuestionIds(bank, null, 2)).toHaveLength(2)
  })

  it('counts topics and keeps modules separate', () => {
    const topics = getTopics([...bank, fakeQuestion('q4', 'Remedies', 'Tort')])
    expect(topics.map(({ module, topic, count }) => [module, topic, count])).toEqual([
      ['Module one', 'Terms', 2],
      ['Module one', 'Remedies', 1],
      ['Tort', 'Remedies', 1],
    ])
    expect(getModules([...bank, fakeQuestion('q4', 'Remedies', 'Tort')])).toEqual([
      { module: 'Module one', count: 3, topics: 2 },
      { module: 'Tort', count: 1, topics: 1 },
    ])
  })
})

describe('answering', () => {
  it('lets you change your mind until you check the answer', () => {
    let session = selectOption(startSession(['q1', 'q2']), 'B')
    session = checkAnswer(selectOption(session, 'A'))
    expect(session.answers).toEqual({ q1: 'A' })
    expect(selectOption(session, 'C')).toBe(session)
    expect(checkAnswer(session)).toBe(session)
  })

  it('does not move on without an answer', () => {
    const session = startSession(['q1', 'q2'])
    expect(checkAnswer(session)).toBe(session)
    expect(goNext(selectOption(session, 'A')).position).toBe(0)
  })

  it('finishes after the last question', () => {
    let session = answer(startSession(['q1', 'q2']), 'A')
    expect(session).toMatchObject({ position: 1, finished: false, selected: null })
    session = answer(session, 'B')
    expect(session.finished).toBe(true)
  })
})

describe('scoring', () => {
  it('gives the score, wrong answers and topic breakdown', () => {
    let session = startSession(['q1', 'q2', 'q3'])
    session = answer(answer(answer(session, 'A'), 'B'), 'A')
    const results = getResults(session, byId)
    expect(results).toMatchObject({ correct: 2, total: 3, wrongIds: ['q2'] })
    expect(results.topics.map(({ topic, correct, total }) => [topic, correct, total])).toEqual([
      ['Terms', 1, 2],
      ['Remedies', 1, 1],
    ])
  })

  it('counts unanswered questions as wrong', () => {
    expect(getResults(startSession(['q1', 'q2']), byId)).toMatchObject({
      correct: 0,
      total: 2,
      wrongIds: ['q1', 'q2'],
    })
  })
})
