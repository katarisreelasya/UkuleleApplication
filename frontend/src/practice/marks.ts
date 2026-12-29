import { create } from 'zustand'

/** What has been practised, and the best quiz scores. Kept in this browser. */
const KEY = 'ukesync-practice'

interface Marks { done: string[]; best: Record<string, number> }

function read(): Marks {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { done: Array.isArray(kept.done) ? kept.done : [], best: kept.best ?? {} }
  } catch {
    return { done: [], best: {} }
  }
}

export const useMarks = create<Marks>(read)

function save(change: Partial<Marks>) {
  useMarks.setState(change)
  const { done, best } = useMarks.getState()
  localStorage.setItem(KEY, JSON.stringify({ done, best }))
}

export function markDone(id: string) {
  const { done } = useMarks.getState()
  if (!done.includes(id)) save({ done: [...done, id] })
}

export function keepBest(id: string, score: number) {
  const { best } = useMarks.getState()
  if (score > (best[id] ?? -1)) save({ best: { ...best, [id]: score } })
}
