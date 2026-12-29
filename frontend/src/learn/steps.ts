import type { Chord, PickingPattern } from '../types'
import type { Exercise } from './classes'

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const OPEN = [7, 0, 4, 9]

/** What to play in one half-beat of an exercise. */
export interface Step {
  chord: Chord | null
  label: string
  stroke: 'D' | 'U' | null
  notes: { string: number; fret: number }[]
}

export const noteName = (string: number, fret: number) => NOTE_NAMES[(OPEN[string] + fret) % 12]

/** Spell an exercise out as half-beats, ready to loop. */
export function toSteps(exercise: Exercise, chords: Chord[], patterns: PickingPattern[]): Step[] {
  if (exercise.kind === 'strings') return []
  if (exercise.kind === 'tune') {
    let label = ''
    return exercise.notes.flatMap((note) => {
      if (note) label = noteName(...note)
      const played = note ? [{ string: note[0], fret: note[1] }] : []
      return [
        { chord: null, label, stroke: null, notes: played },
        { chord: null, label, stroke: null, notes: [] },
      ]
    })
  }
  return exercise.chords.flatMap((name) => {
    const chord = chords.find((c) => c.name === name)
    if (!chord) return []
    const base = { chord, label: chord.label }
    if (exercise.kind === 'strum') {
      return exercise.pattern.map((s): Step => ({ ...base, stroke: s === '-' ? null : s, notes: [] }))
    }
    const pattern = patterns.find((p) => p.id === exercise.pattern)
    return (pattern?.slots ?? []).map((strings): Step => ({
      ...base, stroke: null, notes: strings.map((string) => ({ string, fret: chord.frets[string] })),
    }))
  })
}
