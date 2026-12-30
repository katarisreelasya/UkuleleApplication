import { COURSE_LESSONS, COURSE_SONGS } from '../learn/course'
import { BASIC_SONGS } from './basicSongs'
import type { Drill } from './exercises'
import { INDIAN_SONGS, type IndianSong } from './indianSongs'
import { CLASSICS } from './tabs'

/** A song that comes with UkeSync: an Indian one, a basic one, a classic, or the practice song of a module */
export function builtInSong(id: string | undefined): Drill | IndianSong | undefined {
  const known = [...INDIAN_SONGS, ...BASIC_SONGS, ...CLASSICS].find((s) => s.id === id)
  if (known) return known
  const entry = COURSE_SONGS.find((s) => s.id === id)
  const task = COURSE_LESSONS.find((l) => l.id === id)?.tasks.find((t) => t.kind === 'drill' && t.song)
  // Some modules end with a film song
  const film = INDIAN_SONGS.find((s) => s.title === entry?.title)
  if (entry && task?.kind === 'drill') return { id: entry.id, title: entry.title, skill: 'strumming', about: `${entry.about}. ${task.about}`, exercise: task.exercise, ...(film && { from: film.from }) }
}
