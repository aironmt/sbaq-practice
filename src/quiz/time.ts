// Turns milliseconds into words.

/** For the countdown, such as "8:05". Rounds up, so it shows 0:00 only when time is up. */
export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** For descriptions, such as "9 min" or "1 min 48 sec". */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return [minutes > 0 && `${minutes} min`, rest > 0 && `${rest} sec`].filter(Boolean).join(' ')
}
