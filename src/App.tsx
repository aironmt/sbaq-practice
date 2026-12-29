import { useEffect, useRef, useState } from 'react'
import { questions, questionsById } from './questions/index.ts'
import { checkAndRecord, recordFinishedTimed } from './quiz/mistakes.ts'
import { shuffle } from './quiz/pick.ts'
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
import { Home } from './screens/Home.tsx'
import { Practice } from './screens/Practice.tsx'
import { Results } from './screens/Results.tsx'
import { Timed } from './screens/Timed.tsx'
import { loadState, saveState, type AppState } from './storage.ts'

const validIds = new Set(questionsById.keys())
const TICK_MS = 1000
// A longer gap means the phone was asleep or the app was frozen, so don't charge for it.
const LONGEST_TICK_MS = 2 * TICK_MS

export function App() {
  const [state, setState] = useState(() => loadState(validIds))
  const [canSave, setCanSave] = useState(true)
  const latest = useRef(state)
  const { session, open, mistakes, stats } = state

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

  const start = (mode: SessionMode, ids: string[]) =>
    update(() => ({ session: startSession(ids, mode), open: true }))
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
  } else {
    screen = (
      <Home
        bank={questions}
        unfinished={session && !session.finished ? session : null}
        mistakeIds={Object.keys(mistakes)}
        stats={stats}
        onStart={start}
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
