// The quieter part of Home, below the Start button.
import { useState } from 'react'
import { config } from '../config.ts'
import { isInstalled, useOfflineReady } from '../offline.ts'
import { describeStats, type Stats } from '../quiz/stats.ts'

export function HomeExtras({ stats }: { stats: Stats }) {
  const offlineReady = useOfflineReady()
  return (
    <div className="extras">
      {stats.days.length > 0 && <ShareStats stats={stats} />}
      {!isInstalled() && <InstallHelp />}
      <p className="muted small" role="status">
        {offlineReady && '✓ Saved on this device, so it works offline.'}
      </p>
    </div>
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
      <p>You've {describeStats(stats)}. This stays on your device unless you share it.</p>
      <button className="secondary" onClick={share}>
        Share my stats
      </button>
      <p role="status" className="share-message">
        {message}
      </p>
    </section>
  )
}

function InstallHelp() {
  return (
    <details className="card">
      <summary>Add this app to your phone</summary>
      <p>
        <strong>iPhone:</strong> open this page in Safari, tap Share, then Add to Home Screen.
      </p>
      <p>
        <strong>Android:</strong> open this page in Chrome, tap the menu, then Add to Home screen or
        Install app.
      </p>
      <p className="muted">
        Do this before you start practising. On iPhone, progress made in Safari doesn't move to the
        installed app, and Safari may delete it if you don't visit for a while.
      </p>
    </details>
  )
}
