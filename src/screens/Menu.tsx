import { useState } from 'react'
import { config } from '../config.ts'
import { describeStats, type Stats } from '../quiz/stats.ts'
import { feedbackLink } from '../report.ts'
import { PageHeader } from './parts.tsx'

export function Menu({ stats }: { stats: Stats }) {
  return (
    <>
      <PageHeader title="Menu" back="Home" href="#" />
      <nav aria-label="Menu">
        <ul className="links">
          <li>
            <a href="#settings">
              <span>
                <strong>Settings</strong>
                <span className="hint">Exam date, extra time, text size and dark mode</span>
              </span>
              <span aria-hidden="true">›</span>
            </a>
          </li>
          <li>
            <a href={feedbackLink(config.reportEmail)}>
              <span>
                <strong>Send feedback</strong>
                <span className="hint">Opens your email app</span>
              </span>
              <span aria-hidden="true">›</span>
            </a>
          </li>
        </ul>
      </nav>
      <ShareStats stats={stats} />
    </>
  )
}

function ShareStats({ stats }: { stats: Stats }) {
  const [message, setMessage] = useState('')
  const text = `${config.appName}: I've ${describeStats(stats)}.`

  async function share() {
    setMessage('')
    try {
      if (navigator.share) {
        await navigator.share({ text })
      } else {
        await navigator.clipboard.writeText(text)
        setMessage('Copied. Paste it into a message to share it.')
      }
    } catch (error) {
      // AbortError means the user closed the share menu, so there is nothing to say.
      if (error instanceof DOMException && error.name === 'AbortError') return
      setMessage(`Sharing isn't available here. You can copy this instead: ${text}`)
    }
  }

  return (
    <section className="card" aria-labelledby="stats-heading">
      <h2 id="stats-heading">Your practice</h2>
      {stats.days.length === 0 ? (
        <p>Nothing yet. Your practice will be counted here, on this device only.</p>
      ) : (
        <>
          <p>You've {describeStats(stats)}. This stays on your device unless you share it.</p>
          <button className="secondary" onClick={share}>
            Share my stats
          </button>
        </>
      )}
      <p role="status" className="share-message">
        {message}
      </p>
    </section>
  )
}
