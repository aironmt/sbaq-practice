// The quieter part of Home, below the main button.
import { isInstalled, useOfflineReady } from '../offline.ts'

export function HomeExtras() {
  const offlineReady = useOfflineReady()
  return (
    <div className="extras">
      {!isInstalled() && <InstallHelp />}
      <p className="muted small" role="status">
        {offlineReady && '✓ Saved on this device, so it works offline.'}
      </p>
    </div>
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
