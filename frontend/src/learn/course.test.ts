import { describe, expect, it } from 'vitest'
import type { Beat, Chord } from '../types'
import { ALL_LESSONS, type Exercise } from './classes'
import { COURSE_LESSONS, COURSES, EVERY_LESSON } from './course'
import { DEMOS, PARTS } from './demos'
import { CHORDS as SHAPES } from './hearChords'
import { METERS, slotSeconds } from './meter'
import { SCALES } from './scales'
import { noteName, toDue, toSteps } from './steps'

const CHORDS = Object.entries(SHAPES).map(([name, frets]): Chord => ({
  name, label: name, frets, fingers: frets, tip: '', beginner: true, root: name, quality: '', in_songs: true,
}))

const PICKING = [{ id: 'steps', name: '', about: '', slots: [[0], [], [1], [], [2], [], [3], []] }]
const MODULES = COURSES.flatMap((c) => c.modules)
/** How many slots an exercise should have, and that every chord in it is known */
function expectWhole(exercise: Exercise) {
  if (exercise.kind === 'tune') return exercise.notes.forEach((n) => n && expect(n[0] >= 0 && n[0] < 4 && n[1] >= 0 && n[1] <= 12).toBe(true))
  if (exercise.kind === 'strings') throw new Error(exercise.kind)
  const { slots } = METERS[exercise.meter ?? '4/4']
  expect(toSteps(exercise, CHORDS, PICKING)).toHaveLength(exercise.chords.length * slots)
  if (exercise.kind !== 'strum') return
  if (exercise.patterns) expect(exercise.patterns).toHaveLength(exercise.chords.length)
  for (const pattern of [exercise.pattern, ...(exercise.patterns ?? [])]) expect(pattern).toHaveLength(slots)
}

it('has the modules of all six courses', () => {
  expect(COURSES.map((c) => c.modules.map((m) => [m.number, m.lessons.length]))).toEqual([
    [[1, 7], [2, 6]], [[5, 3], [6, 4], [7, 3], [8, 3], [9, 4], [10, 4], [11, 4]],
    [[1, 3], [2, 4], [3, 3]], [[1, 4], [2, 4], [3, 4], [4, 4], [5, 5], [6, 4], [7, 1]], [[1, 4], [2, 4]], [[1, 4], [2, 3], [3, 4]],
  ])
})

it.each(MODULES.filter((m) => m.id !== 'chord-master').map((m) => [m.title, m] as const))('%s ends with a song to play with a band', (_, module) => {
  const songs = module.lessons.at(-1)!.tasks.filter((t) => t.kind === 'drill')
  expect(songs.length).toBeGreaterThan(1)
  for (const { song, exercise, goal } of songs) {
    expect([song, 'rounds' in goal, !!exercise.backing]).toEqual([true, true, true])
    expect(new Set('chords' in exercise ? exercise.chords : []).size).toBeGreaterThan(1)
  }
})

it('checks every chord with the microphone in each module that teaches or plays it', () => {
  const checked = Object.fromEntries(MODULES.map((m) => [`${COURSES.findIndex((c) => c.modules.includes(m)) + 1}.${m.number}`, m.lessons.flatMap((l) => l.check ?? [])]))
  expect(checked).toEqual({
    '1.1': ['C'], '1.2': ['Am', 'F', 'G'], '2.5': ['C', 'Am', 'F', 'G'], '2.6': ['A', 'Em'], '2.7': ['C', 'G', 'Am', 'F'], '2.8': ['D', 'C', 'G', 'Am'],
    '2.9': ['Gm', 'D'], '2.10': ['C', 'F', 'G', 'Am'], '2.11': ['C', 'Am', 'F', 'G'],
    '3.1': ['C', 'F', 'G', 'Am'], '3.2': ['C', 'Am', 'F', 'G'], '3.3': ['C', 'G', 'Am', 'F'],
    '4.1': ['Cmaj7', 'Am7', 'G7'], '4.2': ['E7', 'B7'], '4.3': ['A7', 'E7', 'A7', 'B7'], '4.4': ['Cm', 'Fm', 'D#'], '4.5': ['F#m', 'B', 'E'], '4.6': ['Bm', 'A#', 'Bm', 'A#', 'F#m', 'E'], '4.7': [],
    '5.1': ['C', 'C', 'Am', 'F', 'G'], '5.2': ['C', 'Am', 'F', 'G'], '6.1': [], '6.2': ['C', 'F', 'G'], '6.3': ['C7', 'F7', 'G7'],
  })
})

it('keeps lesson and module ids apart, as progress is saved under them', () => {
  expect(new Set(EVERY_LESSON.map((l) => l.id)).size).toBe(COURSE_LESSONS.length + ALL_LESSONS.length)
  const modules = COURSES.flatMap((c) => c.modules.map((m) => m.id))
  expect(new Set(modules).size).toBe(modules.length)
})

describe.each(COURSE_LESSONS.map((l) => [l.id, l] as const))('%s', (_, lesson) => {
  it('has a quiz whose right answers exist', () => {
    expect(lesson.quiz.length).toBeGreaterThan(lesson.id === 'chord-master-test' ? -1 : 0)
    lesson.quiz.forEach((q) => expect(q.answers[q.right]).toBeTruthy())
  })
  it('has tasks that can be played', () => {
    expect(new Set(lesson.tasks.map((t) => t.id)).size).toBe(lesson.tasks.length)
    expect(lesson.tasks.map((t) => t.id)).not.toContain('quiz')
    for (const task of lesson.tasks) {
      if (task.kind === 'drill') expectWhole(task.exercise)
      if (task.kind !== 'listen') continue
      expectWhole(task.exercise)
      const steps = toSteps(task.exercise, CHORDS, PICKING)
      if (task.exercise.kind !== 'jam') expect(toDue(steps, task.exercise).length * task.rounds).toBeGreaterThanOrEqual(8)
    }
    [...(lesson.chords ?? []), ...(lesson.check ?? [])].forEach((name) => expect(SHAPES[name]).toBeTruthy())
    lesson.quiz.forEach((q) => q.hear && expectWhole(q.hear))
  })
  it('has a demonstration whose bars and chords are whole', () => {
    for (const { show, play } of DEMOS[lesson.demo]) {
      if (show.kind === 'parts' && show.part) expect(PARTS[show.part]).toBeTruthy()
      if (show.kind === 'chord' && show.chord !== 'Open') expect(SHAPES[show.chord]).toBeTruthy()
      if (!play) continue
      if (!play.pick && !play.tune) expect(play.pattern).toMatch(/^[DUAsX-]+$/)
      expectWhole(play.tune ? { ...play, kind: 'tune', notes: play.tune } : play.pick ? { ...play, kind: 'pick', pattern: play.pick } : { ...play, kind: 'strum', pattern: [...play.pattern] as Beat[] })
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

it('splits a beat into three equal parts for triplets', () => {
  const steps = toSteps({ kind: 'strum', bpm: 60, meter: 'triplets', chords: ['C'], pattern: [...'DUDDUDDUDDUD'] as Beat[] }, CHORDS, [])
  const due = toDue(steps, { bpm: 60, meter: 'triplets' })
  expect(due.map((d) => Math.round(d.at * 3))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  expect(slotSeconds(0, 60, false, 'triplets') * 12).toBeCloseTo(4)
})

it('teaches scales whose notes lie where it says', () => {
  for (const { notes, spots } of Object.values(SCALES)) {
    spots.forEach((s) => expect(noteName(s.string, s.fret).replace('F#', 'Gb')).toBe(s.name === 'F#' ? 'Gb' : s.name))
    expect(new Set(spots.map((s) => ([67, 60, 64, 69][s.string] + s.fret) % 12))).toEqual(new Set(notes))
  }
})
