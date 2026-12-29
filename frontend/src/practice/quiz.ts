/** Questions of the chord quiz */
import { sameChord, shuffled } from '../learn/master'
import type { Chord } from '../types'

export const QUIZZES = [
  { id: 'name', name: 'Name the chord', about: 'See a picture, and choose its name.' },
  { id: 'place', name: 'Find the fingers', about: 'Read a name, and put the fingers on the neck.' },
  { id: 'ear', name: 'By ear', about: 'Hear a chord, and choose which one it was.' },
  { id: 'mixed', name: 'A bit of everything', about: 'All three kinds, mixed up.' },
] as const
export type QuizId = (typeof QUIZZES)[number]['id']
export type Kind = Exclude<QuizId, 'mixed'>
export const LENGTH = 10

const HARDER = ['Gm', 'Bm', 'Cm', 'Fm', 'E', 'B', 'A#', 'D#', 'F#m', 'B7', 'D7', 'Cmaj7', 'Fmaj7', 'Am7', 'Dm7']
export const LEVELS = { easy: 'First chords', all: 'More chords' } as const
export type Level = keyof typeof LEVELS

export const poolOf = (level: Level, chords: Chord[]) => chords.filter((c) => c.beginner || (level === 'all' && HARDER.includes(c.name)))

export interface Question { kind: Kind; chord: Chord; options: Chord[] }

/** Ten questions with no chord twice in a row. The choices never include two chords with the same notes, as both would be right. */
export function makeQuiz(id: QuizId, level: Level, chords: Chord[]): Question[] {
  const pool = poolOf(level, chords)
  if (pool.length < 4) return []
  const kinds: Kind[] = id === 'mixed' ? shuffled(Array.from({ length: LENGTH }, (_, i) => (['name', 'place', 'ear'] as const)[i % 3])) : Array(LENGTH).fill(id)
  let bag: Chord[] = []
  return kinds.map((kind) => {
    if (!bag.length) bag = shuffled(pool)
    const chord = bag.pop()!
    const others: Chord[] = []
    for (const c of shuffled(pool)) {
      if (others.length < 3 && [chord, ...others].every((o) => !sameChord(o.frets, c.frets))) others.push(c)
    }
    return { kind, chord, options: shuffled([chord, ...others]) }
  })
}
