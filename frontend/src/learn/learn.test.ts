import { expect, it } from 'vitest'
import type { Chord, PickingPattern } from '../types'
import { ALL_LESSONS } from './classes'
import { noteName, toSteps } from './steps'

const chord = (name: string, frets: number[]): Chord => ({ name, label: name, frets, fingers: [], tip: '', beginner: true, root: name, quality: '', in_songs: true })
const CHORDS = ['C', 'Am', 'F', 'G7', 'G', 'Em', 'D', 'A#', 'C7'].map((n) => chord(n, [0, 0, 0, 3]))
// The ids and shape of ukulele_engine/picking.py
const PATTERNS: PickingPattern[] = ['steps', 'rising', 'pinch', 'thumb'].map((id) => ({
  id, name: id, about: '', slots: [[0, 3], [1], [2], [1], [0, 3], [1], [2], [1]],
}))

it('gives every lesson its own id', () => {
  expect(new Set(ALL_LESSONS.map((l) => l.id)).size).toBe(ALL_LESSONS.length)
})

it.each(ALL_LESSONS.map((l) => [l.id, l.exercise] as const))('%s spells out whole bars', (_, exercise) => {
  const steps = toSteps(exercise, CHORDS, PATTERNS)
  if (exercise.kind === 'strings') return expect(steps).toEqual([])
  const bars = exercise.kind === 'tune' ? exercise.notes.length / 4 : exercise.chords.length
  expect(steps).toHaveLength(bars * 8) // fewer means a chord or pattern name is wrong
})

it('plays Twinkle, Twinkle in C', () => {
  const tune = ALL_LESSONS.find((l) => l.id === 'read-tab')!.exercise
  const notes = toSteps(tune, [], []).flatMap((s) => s.notes.map((n) => noteName(n.string, n.fret)))
  expect(notes.join(' ')).toBe('C C G G A A G F F E E D D C')
})
