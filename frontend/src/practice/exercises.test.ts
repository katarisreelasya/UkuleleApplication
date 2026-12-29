import { describe, expect, it } from 'vitest'
import { noteName, toSteps } from '../learn/steps'
import type { Chord, PickingPattern } from '../types'
import { dailySet, DRILLS, favouritesDrill, SKILLS } from './exercises'

// The beginner chords of ukulele_engine/shapes.py and the patterns of picking.py
const CHORDS = ['C', 'Am', 'F', 'G', 'G7', 'Dm', 'A', 'D', 'Em', 'C7', 'A7', 'E7'].map(
  (name): Chord => ({ name, label: name, frets: [0, 0, 0, 3], fingers: [], tip: '', beginner: true, root: name, quality: '', in_songs: true }),
)
const PATTERNS = ['steps', 'rising', 'wave', 'pinch', 'thumb'].map(
  (id): PickingPattern => ({ id, name: id, about: '', slots: Array.from({ length: 8 }, () => [0]) }),
)

it('gives every exercise its own id', () => {
  expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length)
})

it.each(DRILLS.map((d) => [d.id, d.exercise] as const))('%s spells out four whole bars', (_, exercise) => {
  expect(toSteps(exercise, CHORDS, PATTERNS)).toHaveLength(32)
})

describe('favouritesDrill', () => {
  it('needs two chords to change between', () => {
    expect(favouritesDrill([])).toBeUndefined()
    expect(favouritesDrill(['C'])).toBeUndefined()
  })
  it('plays a bar of each, and two of them twice', () => {
    const names = (chords: string[]) =>
      toSteps(favouritesDrill(chords)!.exercise, CHORDS, []).filter((_, i) => i % 8 === 0).map((s) => s.label)
    expect(names(['C7', 'G', 'Dm'])).toEqual(['C7', 'G', 'Dm'])
    expect(names(['C', 'G'])).toEqual(['C', 'G', 'C', 'G'])
  })
})

it('puts tune notes where they sound right', () => {
  const ode = DRILLS.find((d) => d.id === 'ode')!.exercise
  const heard = toSteps(ode, [], []).flatMap((s) => s.notes.map((n) => noteName(n.string, n.fret)))
  expect(heard.join(' ')).toBe('E E F G G F E D C C D E E D D')
})

describe('dailySet', () => {
  const days = Array.from({ length: 140 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))
  it('has one exercise for each skill, the same all day', () => {
    for (const day of days) expect(dailySet(day).map((d) => d.skill)).toEqual(Object.keys(SKILLS))
    expect(dailySet(days[3])).toEqual(dailySet(days[3]))
  })
  it('changes completely from one day to the next', () => {
    days.slice(1).forEach((day, i) => {
      const before = dailySet(days[i])
      dailySet(day).forEach((d, k) => expect(d.id).not.toBe(before[k].id))
    })
  })
  it('gets round to every exercise', () => {
    expect(new Set(days.flatMap((d) => dailySet(d).map((x) => x.id))).size).toBe(DRILLS.length)
  })
})
