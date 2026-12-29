/** Short ways to write the exercises of the course */
import type { Beat, PickingPattern } from '../types'
import type { Exercise } from './classes'
import type { Task } from './course'
import type { ScaleId } from './scales'

export const strokes = (pattern: string) => [...pattern] as Beat[]
export const DOWNS = strokes('D-D-D-D-')
export const DOWN_UPS = strokes('DUDUDUDU')
export const ONE_AND_THREE = strokes('D---D---')

const onBeats = (...strings: number[]) => strings.flatMap((s) => [[s], []])

/** One string on each beat. With `thumb` the thumb plays them all. */
export const PICKS: (PickingPattern & { thumb?: boolean })[] = [
  { id: 'reverse', name: 'Reverse', about: '', slots: onBeats(3, 2, 1, 0) },
  { id: 'crossing', name: 'Crossing', about: '', slots: onBeats(0, 2, 1, 3) },
  { id: 'thumb-steps', name: 'Thumb across', about: '', slots: onBeats(0, 1, 2, 3), thumb: true },
  { id: 'thumb-low', name: 'Thumb on G and C', about: '', slots: onBeats(0, 1, 0, 1), thumb: true },
  { id: 'thumb-high', name: 'Thumb on E and A', about: '', slots: onBeats(2, 3, 2, 3), thumb: true },
]

type Strumming = Extract<Exercise, { kind: 'strum' }>
type Extra = Pick<Exercise, 'meter' | 'swing' | 'backing'>

export const strum = (bpm: number, pattern: Beat[], ...chords: string[]): Strumming => ({ kind: 'strum', bpm, chords, pattern })
/** Strums each chord in turn, with a meter, a swing or a band */
export const strumTo = (extra: Extra, bpm: number, pattern: string, chords: string): Strumming => ({ ...extra, ...strum(bpm, strokes(pattern), ...chords.split(' ')) })
export const pick = (bpm: number, chords: string, extra: Extra = {}): Exercise => ({ kind: 'pick', bpm, chords: chords.split(' '), pattern: 'steps', ...extra })
/** Picks each chord with one of the patterns below, or of the server */
export const pickAs = (pattern: string, bpm: number, chords: string, extra: Extra = {}): Exercise => ({ ...extra, kind: 'pick', bpm, chords: chords.split(' '), pattern })
export const jam = (scale: ScaleId, bpm: number, chords: string, extra: Extra): Exercise => ({ ...extra, kind: 'jam', bpm, chords: chords.split(' '), scale })

/** A practice song: once with UkeSync's ukulele to lean on, and once with only the band */
export const songTasks = (name: string, exercise: Exercise, rounds: number, challenge: string): Task[] => [
  { id: 'song', kind: 'drill', song: true, name, about: `Play along with the band, ${rounds} times round. Turn the tempo down if you need to.`, exercise, goal: { rounds } },
  { id: 'challenge', kind: 'drill', song: true, solo: true, name: 'Final challenge', about: `${challenge} This time you are the only ukulele: the band plays, and UkeSync does not.`, exercise, goal: { rounds } },
]

/** Plays the exercise for the microphone, to be judged */
export const listen = (exercise: Exercise, rounds: number, about: string, name = 'Play it for UkeSync'): Task => ({ id: 'listen', kind: 'listen', name, about, exercise, rounds })
