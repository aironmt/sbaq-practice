import { useEffect, useState } from 'react'

/**
 * Saves the app for offline use. Browsers allow this only on secure (https) addresses and on
 * localhost, and it is off while developing so that edits show up straight away.
 */
export async function saveForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    const registration = await navigator.serviceWorker.register('./sw.js')
    // Look for new questions now and whenever the app comes back on screen. Being offline is
    // fine: the saved version carries on. A new version is used the next time the app opens.
    const checkForUpdate = () => {
      if (!document.hidden) registration.update().catch(() => {})
    }
    checkForUpdate()
    document.addEventListener('visibilitychange', checkForUpdate)
  } catch {
    // Saving isn't possible here, but the app still works online.
  }
}

/** True once every file is saved on this device. */
export function useOfflineReady(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.ready.then(
      () => setReady(true),
      () => {},
    )
  }, [])
  return ready
}

/** True if the app was opened from its own icon instead of a browser tab. */
export function isInstalled(): boolean {
  const isIosApp = 'standalone' in navigator && navigator.standalone === true
  return isIosApp || window.matchMedia('(display-mode: standalone)').matches
}
