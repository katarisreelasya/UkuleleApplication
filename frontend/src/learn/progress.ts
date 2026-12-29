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

/** In a browser that is new to UkeSync, start from the lessons finished in another one */
export function seedDone(ids: string[]) {
  if (localStorage.getItem(DONE_KEY) === null && ids.length) saveDone(ids)
}

export const saveDone = (ids: string[]) => localStorage.setItem(DONE_KEY, JSON.stringify(ids))

const TASKS_KEY = 'ukesync-lesson-tasks'

/** Parts of the course lessons finished so far, by lesson, so that a reload loses nothing */
export function loadTasks(): Record<string, string[]> {
  try {
    const saved = JSON.parse(localStorage.getItem(TASKS_KEY) ?? '{}')
    return Object.fromEntries(Object.entries(saved ?? {}).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])))
  } catch {
    return {}
  }
}

export const saveTasks = (lesson: string, tasks: string[]) => localStorage.setItem(TASKS_KEY, JSON.stringify({ ...loadTasks(), [lesson]: tasks }))
