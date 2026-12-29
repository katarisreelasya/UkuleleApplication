const DONE_KEY = 'ukesync-lessons-done'

/** Ids of the finished lessons, kept in this browser */
export function loadDone(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export const saveDone = (ids: string[]) => localStorage.setItem(DONE_KEY, JSON.stringify(ids))
