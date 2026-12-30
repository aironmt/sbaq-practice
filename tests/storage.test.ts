import { describe, expect, it } from 'vitest'
import { checkAnswer, goNext, moveTo, selectOption, spendTime, startSession } from '../src/quiz/session.ts'
import { DEFAULT_SETTINGS, type Settings } from '../src/settings.ts'
import { loadState, saveState, STORAGE_KEY, type AppState } from '../src/storage.ts'

const ids = new Set(['q1', 'q2', 'q3'])
const nothing: AppState = {
  session: null,
  open: false,
  mistakes: {},
  stats: { days: [], answered: 0 },
  settings: DEFAULT_SETTINGS,
}

function fakeStore(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
  return () => store
}

const afterOne = goNext(checkAnswer(selectOption(startSession(['q1', 'q2', 'q3']), 'A')))

describe('saving progress', () => {
  it('starts empty', () => {
    expect(loadState(ids, fakeStore())).toEqual(nothing)
  })

  it('restores everything exactly after every kind of tap', () => {
    const selected = selectOption(afterOne, 'C')
    const checked = checkAnswer(selected)
    const finished = { ...checked, position: 2, finished: true }
    const finalTwo = startSession(['q1'], 'finalTwo')
    for (const session of [finalTwo, afterOne, selected, checked, finished]) {
      const store = fakeStore()
      const stats = { days: ['2027-01-31'], answered: 4 }
      const settings: Settings = {
        theme: 'dark',
        textSize: 'large',
        extraTime: 25,
        examDate: '2027-05-14',
      }
      const state = { session, open: true, mistakes: { q2: 0, q3: 1 }, stats, settings }
      expect(saveState(state, store)).toBe(true)
      expect(loadState(ids, store)).toEqual(state)
    }
  })

  it('ignores damaged or unknown data instead of crashing', () => {
    const damaged = [
      'not json',
      'null',
      '[]',
      '{"version":99,"session":{}}',
      '{"version":1,"session":5,"open":true,"mistakes":[]}',
      '{"version":1,"session":{"questionIds":[1,null]},"open":true}',
    ]
    for (const text of damaged) expect(loadState(ids, fakeStore(text))).toEqual(nothing)
  })

  it('opens a quiz saved before Mistakes and Final Two existed', () => {
    const { mode: _mode, remainingMs: _time, extraTime: _extra, ...oldSession } = afterOne
    const store = fakeStore(JSON.stringify({ version: 1, session: oldSession, open: true }))
    expect(loadState(ids, store)).toEqual({ ...nothing, session: afterOne, open: true })
  })

  it('keeps Mistakes even if the saved quiz is damaged', () => {
    const store = fakeStore('{"version":1,"session":5,"open":true,"mistakes":{"q1":1}}')
    expect(loadState(ids, store)).toEqual({ ...nothing, mistakes: { q1: 1 } })
  })

  it('repairs strange Mistakes counts and drops removed questions', () => {
    const mistakes = { q1: 'x' as never, q2: 7, q3: 1, removed: 0 }
    const store = fakeStore()
    saveState({ ...nothing, mistakes }, store)
    expect(loadState(ids, store).mistakes).toEqual({ q1: 0, q2: 0, q3: 1 })
  })

  it('repairs damaged stats', () => {
    const load = (stats: unknown) =>
      loadState(ids, fakeStore(JSON.stringify({ version: 1, stats }))).stats
    expect(load({ days: ['2027-01-31', '2027-01-31', 5, 'x'], answered: 3 })).toEqual({
      days: ['2027-01-31'],
      answered: 3,
    })
    expect(load({ days: 'x', answered: -1 })).toEqual(nothing.stats)
    expect(load('x')).toEqual(nothing.stats)
  })

  it('drops invalid answers but keeps valid ones', () => {
    const store = fakeStore()
    const answers = { q1: 'A', q2: 'Z', other: 'B' }
    saveState({ ...nothing, session: { ...afterOne, answers: answers as never } }, store)
    expect(loadState(ids, store).session?.answers).toEqual({ q1: 'A' })
  })

  it('copes when the current question has been removed', () => {
    const store = fakeStore()
    saveState({ ...nothing, session: selectOption(afterOne, 'C'), open: true }, store)
    expect(loadState(new Set(['q1', 'q3']), store).session).toEqual({
      mode: 'practice',
      questionIds: ['q1', 'q3'],
      answers: { q1: 'A' },
      selected: null,
      position: 1,
      finished: false,
      remainingMs: null,
      extraTime: 0,
    })
    // Only answered questions are left, so go to the results.
    expect(loadState(new Set(['q1']), store).session).toMatchObject({ position: 0, finished: true })
    expect(loadState(new Set(), store)).toEqual(nothing)
  })

  it('restores a timed quiz with its answers, place and time left', () => {
    const session = spendTime(moveTo(selectOption(startSession(['q1', 'q2'], 'timed'), 'B'), 1), 5000)
    const store = fakeStore()
    saveState({ ...nothing, session, open: true }, store)
    expect(loadState(ids, store).session).toEqual(session)
    expect(session.remainingMs).toBe(2 * 108_000 - 5000)
  })

  it('keeps extra time when a quiz is reopened, even if Settings has changed since', () => {
    const session = startSession(['q1', 'q2'], 'timed', 25)
    const store = fakeStore()
    saveState({ ...nothing, session, open: true }, store)
    expect(loadState(ids, store).session).toEqual(session)
    expect(session.remainingMs).toBe(270_000)
  })

  it('repairs each damaged setting without losing the others', () => {
    const load = (settings: unknown) =>
      loadState(ids, fakeStore(JSON.stringify({ version: 1, settings }))).settings
    expect(load({ theme: 'pink', textSize: 9, extraTime: -5, examDate: '2027-05-14' })).toEqual({
      ...DEFAULT_SETTINGS,
      examDate: '2027-05-14',
    })
    expect(load({ theme: 'dark', extraTime: 101, examDate: '2027-02-31' })).toEqual({
      ...DEFAULT_SETTINGS,
      theme: 'dark',
    })
    expect(load('x')).toEqual(DEFAULT_SETTINGS)
  })

  it('repairs an impossible time left', () => {
    const timed = startSession(['q1'], 'timed')
    const timeAfterLoading = (remainingMs: unknown) => {
      const store = fakeStore()
      saveState({ ...nothing, session: { ...timed, remainingMs: remainingMs as number } }, store)
      return loadState(ids, store).session?.remainingMs
    }
    expect([-5, 9e9, 'x', null].map(timeAfterLoading)).toEqual([0, 108_000, 108_000, 108_000])
  })

  it('does not end a timed quiz because a question was removed', () => {
    const session = moveTo(selectOption(startSession(['q1', 'q2'], 'timed'), 'A'), 1)
    const store = fakeStore()
    saveState({ ...nothing, session }, store)
    expect(loadState(new Set(['q1']), store).session).toMatchObject({ position: 0, finished: false })
  })

  it('reports when the device refuses to save', () => {
    const blocked = () => {
      throw new Error('Storage is blocked')
    }
    expect(saveState({ ...nothing, session: afterOne }, blocked)).toBe(false)
    expect(loadState(ids, blocked)).toEqual(nothing)
  })
})
