import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { goHome, readPage, useHash } from './pages.ts'
import { questions, questionsById } from './questions/index.ts'
import { checkAndRecord, recordFinishedTimed } from './quiz/mistakes.ts'
import { getModules, shuffle } from './quiz/pick.ts'
import {
  finishTimed,
  goNext,
  moveTo,
  selectOption,
  spendTime,
  startSession,
  type Session,
  type SessionMode,
} from './quiz/session.ts'
import { recordActivity } from './quiz/stats.ts'
import { ConfirmNew } from './screens/ConfirmNew.tsx'
import { Home } from './screens/Home.tsx'
import { Menu } from './screens/Menu.tsx'
import { Practice } from './screens/Practice.tsx'
import { Results } from './screens/Results.tsx'
import { Settings } from './screens/Settings.tsx'
import { Setup } from './screens/Setup.tsx'
import { Timed } from './screens/Timed.tsx'
import { applySettings } from './settings.ts'
import { loadState, saveState, type AppState } from './storage.ts'

const validIds = new Set(questionsById.keys())
const moduleNames = getModules(questions).map(({ module }) => module)
const TICK_MS = 1000
// A longer gap means the phone was asleep or the app was frozen, so don't charge for it.
const LONGEST_TICK_MS = 2 * TICK_MS

export function App() {
  const [state, setState] = useState(() => loadState(validIds))
  const [canSave, setCanSave] = useState(true)
  const latest = useRef(state)
  const { session, open, mistakes, stats, settings } = state
  const unfinished = session && !session.finished ? session : null
  // The quiz waiting for the user to agree to end their unfinished one.
  const [waiting, setWaiting] = useState<{ mode: SessionMode; ids: string[] } | null>(null)
  const hash = useHash()
  const page = readPage(hash, moduleNames)

  useLayoutEffect(() => applySettings(settings), [settings])

  // Move screen readers and the scroll position to the top of each new page. Quizzes do their own.
  const view = session && open ? 'quiz' : waiting ? 'confirm' : hash
  const lastView = useRef(view)
  useEffect(() => {
    if (lastView.current === view) return
    lastView.current = view
    if (view === 'quiz') return
    document.querySelector('h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [view])

  // The Back button drops the question about ending a quiz.
  useEffect(() => setWaiting(null), [hash])

  // Every change comes through here and is saved before the screen updates. It works from the
  // latest state, so a tap and a tick of the clock can never undo each other.
  function update(change: (current: AppState) => Partial<AppState>) {
    const next = { ...latest.current, ...change(latest.current) }
    latest.current = next
    setCanSave(saveState(next))
    setState(next)
  }

  function changeSession(change: (session: Session) => Session) {
    update((current) => {
      if (!current.session) return {}
      const next = change(current.session)
      return {
        session: next,
        mistakes: recordFinishedTimed(current.session, next, current.mistakes, questionsById),
        stats: recordActivity(current.session, next, current.stats),
      }
    })
  }

  // The clock runs only while a timed quiz is on screen. Closing or leaving the app pauses it.
  const clockRunning = open && session?.mode === 'timed' && !session.finished
  useEffect(() => {
    if (!clockRunning) return
    let last = performance.now()

    function chargeTime() {
      const now = performance.now()
      const elapsed = Math.min(now - last, LONGEST_TICK_MS)
      last = now
      changeSession((current) => spendTime(current, elapsed))
    }
    function tick() {
      if (document.hidden) last = performance.now()
      else chargeTime()
    }
    function onVisibilityChange() {
      if (document.hidden) chargeTime()
      else last = performance.now()
    }

    const timer = setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [clockRunning])

  function start(mode: SessionMode, ids: string[]) {
    update((current) => ({
      session: startSession(ids, mode, current.settings.extraTime),
      open: true,
    }))
    setWaiting(null)
    goHome() // So leaving the quiz returns to Home.
  }
  function request(mode: SessionMode, ids: string[]) {
    if (unfinished) setWaiting({ mode, ids })
    else start(mode, ids)
  }
  const leave = () => update(() => ({ open: false }))

  let screen
  if (session && open && session.finished) {
    // Timed mistakes are retried in Practice, where each answer is explained straight away.
    const retryMode = session.mode === 'timed' ? 'practice' : session.mode
    screen = (
      <Results
        session={session}
        onRetry={(ids) => start(retryMode, shuffle(ids))}
        onHome={() => update(() => ({ session: null, open: false }))}
      />
    )
  } else if (session && open && session.mode === 'timed') {
    screen = (
      <Timed
        session={session}
        onSelect={(letter) => changeSession((current) => selectOption(current, letter))}
        onMove={(position) => changeSession((current) => moveTo(current, position))}
        onFinish={() => changeSession(finishTimed)}
        onPause={leave}
      />
    )
  } else if (session && open) {
    screen = (
      <Practice
        session={session}
        mistakes={mistakes}
        onSelect={(letter) => changeSession((current) => selectOption(current, letter))}
        onCheck={() =>
          update((current) => {
            if (!current.session) return {}
            const checked = checkAndRecord(current.session, current.mistakes, questionsById)
            const newStats = recordActivity(current.session, checked.session, current.stats)
            return { ...checked, stats: newStats }
          })
        }
        onNext={() => changeSession(goNext)}
        onHome={leave}
      />
    )
  } else if (waiting) {
    screen = (
      <ConfirmNew
        onConfirm={() => start(waiting.mode, waiting.ids)}
        onCancel={() => setWaiting(null)}
      />
    )
  } else if (page.name === 'setup') {
    screen = (
      <Setup
        key={hash}
        bank={questions}
        module={page.module}
        extraTime={settings.extraTime}
        onStart={request}
      />
    )
  } else if (page.name === 'menu') {
    screen = <Menu stats={stats} />
  } else if (page.name === 'settings') {
    screen = (
      <Settings
        settings={settings}
        onChange={(change) =>
          update((current) => ({ settings: { ...current.settings, ...change } }))
        }
      />
    )
  } else {
    screen = (
      <Home
        bank={questions}
        unfinished={unfinished}
        mistakeIds={Object.keys(mistakes)}
        examDate={settings.examDate}
        onStart={request}
        onResume={() => update(() => ({ open: true }))}
      />
    )
  }

  return (
    <main>
      {!canSave && (
        <p className="notice" role="alert">
          Your browser isn't letting this app save. You can carry on, but your progress will be lost
          if you close it. Private browsing or full storage can cause this.
        </p>
      )}
      {screen}
    </main>
  )
}
