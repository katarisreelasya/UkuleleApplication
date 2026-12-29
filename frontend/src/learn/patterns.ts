/** Short ways to write the exercises of the course */
import type { Stroke } from '../types'
import type { Exercise } from './classes'
import type { Task } from './course'

export const strokes = (pattern: string) => [...pattern] as Stroke[]
export const DOWNS = strokes('D-D-D-D-')
export const DOWN_UPS = strokes('DUDUDUDU')
export const ONE_AND_THREE = strokes('D---D---')

type Strumming = Extract<Exercise, { kind: 'strum' }>
type Extra = Pick<Exercise, 'meter' | 'swing' | 'backing'>

export const strum = (bpm: number, pattern: Stroke[], ...chords: string[]): Strumming => ({ kind: 'strum', bpm, chords, pattern })
/** Strums each chord in turn, with a meter, a swing or a band */
export const strumTo = (extra: Extra, bpm: number, pattern: string, chords: string): Strumming => ({ ...extra, ...strum(bpm, strokes(pattern), ...chords.split(' ')) })
export const pick = (bpm: number, chords: string, extra: Extra = {}): Exercise => ({ kind: 'pick', bpm, chords: chords.split(' '), pattern: 'steps', ...extra })

/** A practice song: once with UkeSync's ukulele to lean on, and once with only the band */
export const songTasks = (name: string, exercise: Exercise, rounds: number, challenge: string): Task[] => [
  { id: 'song', kind: 'drill', song: true, name, about: `Play along with the band, ${rounds} times round. Turn the tempo down if you need to.`, exercise, goal: { rounds } },
  { id: 'challenge', kind: 'drill', song: true, solo: true, name: 'Final challenge', about: `${challenge} This time you are the only ukulele: the band plays, and UkeSync does not.`, exercise, goal: { rounds } },
]
