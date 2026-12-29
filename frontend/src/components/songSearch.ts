import type { Song } from '../types'

export type Filter = 'all' | 'popular' | 'beginner' | 'intermediate' | 'advanced'

/** A song of yours, or one of the tunes to practise that come with UkeSync */
export interface Entry {
  id: string
  title: string
  level: Song['level']
  /** More to find it by, such as its film and language */
  also?: string
}

/** Your rating decides the level: 1 or 2 stars beginner, 3 intermediate, 4 or 5 advanced. Until then, its chords do. */
export function levelFor(entry: Entry, ratings: Record<string, number>): Song['level'] {
  const stars = ratings[entry.id]
  if (!stars) return entry.level
  return stars <= 2 ? 'beginner' : stars === 3 ? 'intermediate' : 'advanced'
}

/** The songs whose title or film has every word typed, and that belong to the filter chosen */
export function findSongs<T extends Entry>(entries: T[], words: string, filter: Filter, favourites: string[], ratings: Record<string, number>): T[] {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean)
  return entries.filter((entry) =>
    wanted.every((w) => `${entry.title} ${entry.also ?? ''}`.toLowerCase().includes(w)) &&
    (filter === 'all' || (filter === 'popular' ? favourites.includes(entry.id) : levelFor(entry, ratings) === filter)))
}

/** The computer-made songs of scripts/make_demo.py are for practice, though they are added like any other */
export const isDemo = (song: { title: string }) => /^demo-(in-c|picked)$/.test(song.title)
