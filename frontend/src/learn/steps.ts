import type { Beat, Chord, PickingPattern } from '../types'
import type { Exercise } from './classes'
import { METERS, slotSeconds } from './meter'
import { PICKS } from './patterns'
import type { Due } from './rhythm'
import { nameIn } from './scales'

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const OPEN = [7, 0, 4, 9]
const SWARA_NAMES = ['Sa', 'Ri', 'Ri', 'Ga', 'Ga', 'Ma', 'Ma', 'Pa', 'Dha', 'Dha', 'Ni', 'Ni']

/** What to play in one half-beat of an exercise. */
export interface Step {
  chord: Chord | null
  label: string
  stroke: 'D' | 'U' | null
  force?: 'strong' | 'soft'
  muted?: boolean
  notes: { string: number; fret: number }[]
  /** The chord the band plays under a tune */
  under?: Chord
}

const noFingers = { frets: [0, 0, 0, 0], fingers: [0, 0, 0, 0], tip: '', beginner: true, root: '', quality: '', in_songs: false }

/** What an exercise can ask for besides chords: no chord at all, and a bar's rest to lift the fingers and put them back */
const SPECIAL: Chord[] = [{ ...noFingers, name: 'Open', label: 'Open' }, { ...noFingers, name: 'Lift', label: 'Lift' }]
export const isRest = (chord?: Chord | null) => chord?.name === 'Lift'

export const chordOf = (name: string, chords: Chord[]) => [...SPECIAL, ...chords].find((c) => c.name === name)

export const noteName = (string: number, fret: number) => NOTE_NAMES[(OPEN[string] + fret) % 12]

const BEATS: Record<Beat, Pick<Step, 'stroke' | 'force' | 'muted'>> = {
  D: { stroke: 'D' }, U: { stroke: 'U' }, '-': { stroke: null }, A: { stroke: 'D', force: 'strong' }, s: { stroke: 'D', force: 'soft' }, X: { stroke: 'D', muted: true },
}

/** A picking pattern of the lessons, or one of the server's */
export const pickOf = (id: string | undefined, patterns: PickingPattern[]) => PICKS.find((p) => p.id === id) ?? patterns.find((p) => p.id === id)

/** Spell an exercise out as half-beats, ready to loop. */
export function toSteps(exercise: Exercise, chords: Chord[], patterns: PickingPattern[]): Step[] {
  if (exercise.kind === 'strings') return []
  if (exercise.kind === 'tune') {
    let label = ''
    const { sa, harmony } = exercise
    const { slots } = METERS[exercise.meter ?? '4/4']
    const under = harmony?.map((bar) => bar.split('/').map((name) => chordOf(name, chords)))
    return exercise.notes.flatMap((note, i) => {
      const inBar = under?.[Math.floor(i / slots)]
      if (note) label = sa !== undefined ? SWARA_NAMES[(OPEN[note[0]] + note[1] - sa + 12) % 12] : (exercise.scale && nameIn(exercise.scale, OPEN[note[0]] + note[1])) ?? noteName(...note)
      const played = note ? [{ string: note[0], fret: note[1] }] : []
      const step: Step = { chord: null, label, stroke: null, notes: played, under: inBar?.[Math.floor(((i % slots) * inBar.length) / slots)] }
      return exercise.quick ? [step] : [step, { ...step, notes: [] }]
    })
  }
  return exercise.chords.flatMap((name, bar) => {
    const chord = chordOf(name, chords)
    if (!chord) return []
    const base = { chord, label: chord.label }
    if (exercise.kind === 'strum') {
      return (exercise.patterns?.[bar] ?? exercise.pattern).map((s): Step => ({ ...base, ...BEATS[isRest(chord) ? '-' : s], notes: [] }))
    }
    if (exercise.kind === 'jam') return Array.from({ length: METERS[exercise.meter ?? '4/4'].slots }, (): Step => ({ ...base, stroke: null, notes: [] }))
    const pattern = pickOf(exercise.pattern, patterns)
    return (pattern?.slots ?? []).map((strings): Step => ({
      ...base, stroke: null, notes: strings.map((string) => ({ string, fret: chord.frets[string] })),
    }))
  })
}

const FORCES = { soft: 0, strong: 2 } as const

/** What the microphone should hear when the steps are played, and when. `steps` has whole bars. */
export function toDue(steps: Step[], { bpm, meter = '4/4', swing }: Pick<Exercise, 'bpm' | 'meter' | 'swing'>): Due[] {
  const { slots } = METERS[meter]
  let at = 0
  return steps.flatMap(({ stroke, force, muted, notes }, i): Due[] => {
    const time = at
    at += slotSeconds(i % slots, bpm, swing, meter)
    if (stroke) return [{ at: time, name: muted ? 'Mute' : stroke === 'D' ? 'Downstroke' : 'Upstroke', force: force ? FORCES[force] : 1, muted }]
    return notes.slice(0, 1).map((note) => ({ at: time, name: `${['G', 'C', 'E', 'A'][note.string]} string`, note }))
  })
}
