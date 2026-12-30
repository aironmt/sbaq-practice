// Saves progress on this device. Saved data may be missing, damaged or from an older
// version of the app, so everything is checked when it is read back.
import { OPTION_LETTERS, type OptionLetter } from './questions/types.ts'
import { CORRECT_TO_CLEAR, type Mistakes } from './quiz/mistakes.ts'
import { timeAllowed, type Session, type SessionMode } from './quiz/session.ts'
import type { Stats } from './quiz/stats.ts'
import { DEFAULT_SETTINGS, isExamDate, isExtraTime, type Settings } from './settings.ts'

export interface AppState {
  session: Session | null
  /** True while the quiz or its results are on screen, so reopening returns there. */
  open: boolean
  mistakes: Mistakes
  stats: Stats
  settings: Settings
}

type Store = Pick<Storage, 'getItem' | 'setItem'>
type JsonObject = Record<string, unknown>

export const STORAGE_KEY = 'sbaq-practice'
const VERSION = 1
const EMPTY: AppState = {
  session: null,
  open: false,
  mistakes: {},
  stats: { days: [], answered: 0 },
  settings: DEFAULT_SETTINGS,
}

// Some browsers throw an error just for mentioning localStorage, so look it up lazily.
const deviceStore = (): Store => window.localStorage

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toLetter(value: unknown): OptionLetter | null {
  return OPTION_LETTERS.find((letter) => letter === value) ?? null
}

/** Quizzes saved by the first version of the app have no mode. */
function readMode(value: unknown): SessionMode {
  return value === 'finalTwo' || value === 'timed' ? value : 'practice'
}

function readTimeLeft(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return limit
  return Math.min(Math.max(value, 0), limit)
}

/** Rebuilds a saved quiz, leaving out any question that has since been removed. */
function readSession(value: unknown, validIds: ReadonlySet<string>): Session | null {
  if (!isObject(value) || !Array.isArray(value.questionIds)) return null

  const savedIds: unknown[] = value.questionIds
  const questionIds = [
    ...new Set(savedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))),
  ]
  if (questionIds.length === 0) return null

  const savedAnswers = isObject(value.answers) ? value.answers : {}
  const answers: Record<string, OptionLetter> = {}
  for (const id of questionIds) {
    const letter = toLetter(savedAnswers[id])
    if (letter) answers[id] = letter
  }

  const mode = readMode(value.mode)
  const isTimed = mode === 'timed'
  const extraTime = isTimed && isExtraTime(value.extraTime) ? value.extraTime : 0
  const timeLimit = timeAllowed(questionIds.length, extraTime)
  const savedId = typeof value.position === 'number' ? savedIds[value.position] : undefined
  let position = questionIds.findIndex((id) => id === savedId)
  const sameQuestion = position !== -1
  if (!sameQuestion) position = questionIds.findIndex((id) => answers[id] === undefined)

  // A timed quiz ends only when the user or the clock ends it.
  const finished = value.finished === true || (position === -1 && !isTimed)
  if (position === -1) position = questionIds.length - 1

  const canSelect =
    !isTimed && !finished && sameQuestion && answers[questionIds[position]!] === undefined
  return {
    mode,
    questionIds,
    answers,
    selected: canSelect ? toLetter(value.selected) : null,
    position,
    finished,
    remainingMs: isTimed ? readTimeLeft(value.remainingMs, timeLimit) : null,
    extraTime,
  }
}

function readMistakes(value: unknown, validIds: ReadonlySet<string>): Mistakes {
  if (!isObject(value)) return {}
  const mistakes: Mistakes = {}
  for (const [id, streak] of Object.entries(value)) {
    if (!validIds.has(id)) continue
    const valid = Number.isInteger(streak) && Number(streak) > 0 && Number(streak) < CORRECT_TO_CLEAR
    mistakes[id] = valid ? Number(streak) : 0
  }
  return mistakes
}

function readStats(value: unknown): Stats {
  if (!isObject(value)) return EMPTY.stats
  const days: unknown[] = Array.isArray(value.days) ? value.days : []
  const isDate = (day: unknown): day is string =>
    typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
  const { answered } = value
  const validCount = typeof answered === 'number' && Number.isInteger(answered) && answered > 0
  return { days: [...new Set(days.filter(isDate))], answered: validCount ? answered : 0 }
}

/** Any setting that is missing or damaged goes back to its default. */
function readSettings(value: unknown): Settings {
  if (!isObject(value)) return DEFAULT_SETTINGS
  const { theme, textSize, extraTime, examDate } = value
  return {
    theme: theme === 'light' || theme === 'dark' ? theme : 'system',
    textSize: textSize === 'large' || textSize === 'largest' ? textSize : 'normal',
    extraTime: isExtraTime(extraTime) ? extraTime : 0,
    examDate: isExamDate(examDate) ? examDate : null,
  }
}

export function loadState(validIds: ReadonlySet<string>, getStore = deviceStore): AppState {
  try {
    const text = getStore().getItem(STORAGE_KEY)
    const data: unknown = text === null ? null : JSON.parse(text)
    if (!isObject(data) || data.version !== VERSION) return EMPTY
    const session = readSession(data.session, validIds)
    return {
      session,
      open: session !== null && data.open === true,
      mistakes: readMistakes(data.mistakes, validIds),
      stats: readStats(data.stats),
      settings: readSettings(data.settings),
    }
  } catch {
    return EMPTY
  }
}

/** Returns false if the device refused to save, so the app can warn the user. */
export function saveState(state: AppState, getStore = deviceStore): boolean {
  try {
    getStore().setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, ...state }))
    return true
  } catch {
    return false
  }
}
