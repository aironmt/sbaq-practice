import { Component, type ReactNode } from 'react'
import { questionsById } from './questions/index.ts'
import { getResults } from './quiz/session.ts'
import { loadState, saveState } from './storage.ts'

/** If a screen breaks, show this instead of a blank page, including any finished score. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    if (!this.state.failed) return this.props.children

    return (
      <main>
        <h1>Something went wrong</h1>
        <p>{savedScore() ?? 'Any answers saved on this device are still here.'}</p>
        <div className="stack">
          <button className="primary" onClick={() => window.location.reload()}>
            Try again
          </button>
          <button className="secondary" onClick={goHome}>
            Go to Home
          </button>
        </div>
      </main>
    )
  }
}

function savedScore(): string | null {
  try {
    const { session } = loadState(new Set(questionsById.keys()))
    if (!session?.finished) return null
    const { correct, total } = getResults(session, questionsById)
    return `Your quiz was saved. You scored ${correct} out of ${total}.`
  } catch {
    return null
  }
}

function goHome() {
  saveState({ ...loadState(new Set(questionsById.keys())), open: false })
  window.location.reload()
}
