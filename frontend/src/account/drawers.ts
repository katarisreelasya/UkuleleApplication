/**
 * Lyrics, finished lessons and much else are kept in the browser under names that start with "ukesync-". When
 * someone else signs in here, those are put away in a drawer of their own, and that person's are taken out.
 */
export const WHO = 'ukesync-account'
const drawer = (id: string) => `ukedrawer:${id}`
/** The server gives the first account what was there before there were accounts, and so does the browser */
const FIRST = '1'

/** Returns whether anything was swapped */
export function change(storage: Storage, to: number | null): boolean {
  const next = to === null ? null : String(to)
  const now = storage.getItem(WHO)
  if (now === next) return false
  const mine = Object.keys(storage).filter((k) => k.startsWith('ukesync-') && k !== WHO)
  const waiting = next === null ? null : storage.getItem(drawer(next))
  if (now === null && next === FIRST && waiting === null) {
    storage.setItem(WHO, next)
    return false
  }
  if (mine.length) storage.setItem(drawer(now ?? 'nobody'), JSON.stringify(Object.fromEntries(mine.map((k) => [k, storage.getItem(k)]))))
  for (const key of mine) storage.removeItem(key)
  if (waiting !== null && next !== null) {
    for (const [key, value] of Object.entries(JSON.parse(waiting) as Record<string, string>)) storage.setItem(key, value)
    storage.removeItem(drawer(next))
  }
  if (next === null) storage.removeItem(WHO)
  else storage.setItem(WHO, next)
  return true
}
