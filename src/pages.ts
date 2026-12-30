// Which page is showing, kept in the address after "#" so the phone's Back button works.
import { useEffect, useState } from 'react'

export type Page =
  | { name: 'home' | 'menu' | 'settings' }
  /** Choosing a quiz. A null module means every subject mixed together. */
  | { name: 'setup'; module: string | null }

const SETUP = '#quiz'

export function setupLink(module: string | null): string {
  return module === null ? SETUP : `${SETUP}/${encodeURIComponent(module)}`
}

/** Any address the app doesn't recognise shows Home. */
export function readPage(hash: string, modules: readonly string[]): Page {
  if (hash === '#menu') return { name: 'menu' }
  if (hash === '#settings') return { name: 'settings' }
  if (hash === SETUP) return { name: 'setup', module: null }
  const module = modules.find((name) => setupLink(name) === hash)
  return module === undefined ? { name: 'home' } : { name: 'setup', module }
}

export function goHome() {
  if (window.location.hash) window.location.hash = ''
}

export function useHash(): string {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const update = () => setHash(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return hash
}
