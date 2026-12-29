import { describe, expect, it } from 'vitest'
import type { Chord, Stroke } from '../types'
import { ALL_LESSONS, type Exercise } from './classes'
import { COURSE_LESSONS, COURSES, EVERY_LESSON } from './course'
import { DEMOS, PARTS } from './demos'
import { METERS, slotSeconds } from './meter'
import { toSteps } from './steps'

const SHAPES: Record<string, [number[], number[]]> = {
  C: [[0, 0, 0, 3], [0, 0, 0, 3]], Am: [[2, 0, 0, 0], [2, 0, 0, 0]], F: [[2, 0, 1, 0], [2, 0, 1, 0]], G: [[0, 2, 3, 2], [0, 1, 3, 2]],
  A: [[2, 1, 0, 0], [2, 1, 0, 0]], Em: [[0, 4, 3, 2], [0, 3, 2, 1]], D: [[2, 2, 2, 0], [1, 2, 3, 0]], Gm: [[0, 2, 3, 1], [0, 2, 3, 1]],
}
const CHORDS = Object.entries(SHAPES).map(([name, [frets, fingers]]): Chord => ({
  name, label: name, frets, fingers, tip: '', beginner: true, root: name, quality: '', in_songs: true,
}))

const PICKING = [{ id: 'steps', name: '', about: '', slots: [[0], [], [1], [], [2], [], [3], []] }]
const MODULES = COURSES.flatMap((c) => c.modules)
/** How many slots an exercise should have, and that every chord in it is known */
function expectWhole(exercise: Exercise) {
  if (exercise.kind !== 'strum' && exercise.kind !== 'pick') throw new Error(exercise.kind)
  const { slots } = METERS[exercise.meter ?? '4/4']
  expect(toSteps(exercise, CHORDS, PICKING)).toHaveLength(exercise.chords.length * slots)
  if (exercise.kind === 'pick') return
  if (exercise.patterns) expect(exercise.patterns).toHaveLength(exercise.chords.length)
  for (const pattern of [exercise.pattern, ...(exercise.patterns ?? [])]) expect(pattern).toHaveLength(slots)
}

it('has the modules of both courses', () => {
  expect(MODULES.map((m) => [m.number, m.lessons.length])).toEqual([[1, 7], [2, 6], [5, 3], [6, 4], [7, 3], [8, 3], [9, 4], [10, 4], [11, 4]])
})

it.each(MODULES.map((m) => [m.title, m] as const))('%s ends with a song to play with a band', (_, module) => {
  const songs = module.lessons.at(-1)!.tasks.filter((t) => t.kind === 'drill')
  expect(songs.length).toBeGreaterThan(1)
  for (const { song, exercise, goal } of songs) {
    expect([song, 'rounds' in goal, !!exercise.backing]).toEqual([true, true, true])
    expect(new Set('chords' in exercise ? exercise.chords : []).size).toBeGreaterThan(1)
  }
})

it('checks every chord with the microphone in each module that teaches or plays it', () => {
  const checked = Object.fromEntries(MODULES.map((m) => [m.number, m.lessons.flatMap((l) => l.check ?? [])]))
  expect(checked).toEqual({
    1: ['C'], 2: ['Am', 'F', 'G'], 5: ['C', 'Am', 'F', 'G'], 6: ['A', 'Em'], 7: ['C', 'G', 'Am', 'F'], 8: ['D', 'C', 'G', 'Am'],
    9: ['Gm', 'D'], 10: ['C', 'F', 'G', 'Am'], 11: ['C', 'Am', 'F', 'G'],
  })
})

it('keeps lesson and module ids apart, as progress is saved under them', () => {
  expect(new Set(EVERY_LESSON.map((l) => l.id)).size).toBe(COURSE_LESSONS.length + ALL_LESSONS.length)
  const modules = COURSES.flatMap((c) => c.modules.map((m) => m.id))
  expect(new Set(modules).size).toBe(modules.length)
})

describe.each(COURSE_LESSONS.map((l) => [l.id, l] as const))('%s', (_, lesson) => {
  it('has a quiz whose right answers exist', () => {
    expect(lesson.quiz.length).toBeGreaterThan(0)
    lesson.quiz.forEach((q) => expect(q.answers[q.right]).toBeTruthy())
  })
  it('has tasks that can be played', () => {
    expect(new Set(lesson.tasks.map((t) => t.id)).size).toBe(lesson.tasks.length)
    expect(lesson.tasks.map((t) => t.id)).not.toContain('quiz')
    for (const task of lesson.tasks) {
      if (task.kind === 'drill') expectWhole(task.exercise)
    }
    [...(lesson.chords ?? []), ...(lesson.check ?? [])].forEach((name) => expect(SHAPES[name]).toBeTruthy())
    lesson.quiz.forEach((q) => q.hear && expectWhole(q.hear))
  })
  it('has a demonstration whose bars and chords are whole', () => {
    for (const { show, play } of DEMOS[lesson.demo]) {
      if (show.kind === 'parts' && show.part) expect(PARTS[show.part]).toBeTruthy()
      if (show.kind === 'chord' && show.chord !== 'Open') expect(SHAPES[show.chord]).toBeTruthy()
      if (!play) continue
      expect(play.pattern).toMatch(/^[DU-]+$/)
      expectWhole(play.pick ? { ...play, kind: 'pick', pattern: play.pick } : { ...play, kind: 'strum', pattern: [...play.pattern] as Stroke[] })
    }
  })
})

it('rests for the whole bar when the fingers lift', () => {
  const steps = toSteps({ kind: 'strum', bpm: 60, chords: ['C', 'Lift'], pattern: ['D', '-', 'D', '-', 'D', '-', 'D', '-'] }, CHORDS, [])
  expect(steps.map((s) => s.stroke ?? '-').join('')).toBe('D-D-D-D---------')
})

it('gives bars a pattern of their own', () => {
  const steps = toSteps({ kind: 'strum', bpm: 60, chords: ['C', 'F'], pattern: ['D', '-'], patterns: [['D', '-'], ['-', 'U']] }, CHORDS, [])
  expect(steps.map((s) => `${s.label}${s.stroke ?? '-'}`)).toEqual(['CD', 'C-', 'F-', 'FU'])
})

it('swings without moving the beat', () => {
  const even = slotSeconds(0, 60) + slotSeconds(1, 60)
  expect(slotSeconds(0, 60, true) + slotSeconds(1, 60, true)).toBeCloseTo(even)
  expect(slotSeconds(0, 60, true)).toBeCloseTo(2 * slotSeconds(1, 60, true))
})
