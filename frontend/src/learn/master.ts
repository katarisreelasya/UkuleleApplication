/** The Chord Master Test: what is asked, and how it is marked */
import { OPEN_MIDI } from '../sound'

export const TEST_CHORDS = ['Cmaj7', 'Am7', 'G7', 'E7', 'B7', 'Cm', 'Fm', 'D#', 'F#m', 'B', 'E', 'Bm', 'A#']
export const TRANSITIONS = [['E7', 'B7'], ['Cm', 'Fm'], ['F#m', 'B', 'E'], ['Bm', 'A#']]
export const PARTS = [
  { id: 'name', name: 'Name the chord', marks: 20, about: 'Five chord pictures. Which chord is each one?' },
  { id: 'place', name: 'Place your fingers', marks: 25, about: 'Five chord names. Put the fingers on the picture of the neck.' },
  { id: 'play', name: 'Play the chord', marks: 25, about: 'Hear five chords, and strum each one for the microphone.' },
  { id: 'change', name: 'Change chords', marks: 15, about: 'Four short changes, strummed on every beat.' },
  { id: 'perform', name: 'Final performance', marks: 15, about: 'All 13 chords in a row, one bar each.' },
] as const
export type PartId = (typeof PARTS)[number]['id']
export const TEST_PASS = 75
export const QUESTIONS = 5

export function shuffled<T>(items: readonly T[]): T[] {
  const all = [...items]
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}

const notesOf = (frets: number[]) => [...new Set(frets.map((f, s) => (OPEN_MIDI[s] + f) % 12))].sort((a, b) => a - b).join()
/** Many chords can be held in more than one way. Any that gives the same notes is right. */
export const sameChord = (a: number[], b: number[]) => notesOf(a) === notesOf(b)

/** Marks for bars played: most for the right chord, the rest for being there on beat 1 */
export const barMarks = (bars: { onTime: boolean; right: boolean }[], marks: number) =>
  bars.length ? (marks * bars.reduce((sum, b) => sum + (b.right ? 0.7 : 0) + (b.onTime ? 0.3 : 0), 0)) / bars.length : 0

export const totalOf = (scores: Partial<Record<PartId, number>>) => Math.round(Object.values(scores).reduce((sum, s) => sum + s, 0))
