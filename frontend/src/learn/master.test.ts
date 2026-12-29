import { expect, it } from 'vitest'
import { CHORDS } from './hearChords'
import { barMarks, PARTS, sameChord, TEST_CHORDS, totalOf, TRANSITIONS } from './master'

it('has 100 marks, and asks only for chords of the course', () => {
  expect(PARTS.reduce((sum, p) => sum + p.marks, 0)).toBe(100)
  ;[...TEST_CHORDS, ...TRANSITIONS.flat()].forEach((name) => expect(CHORDS[name], name).toBeTruthy())
})

it('takes any shape with the same notes for right, and no other chord', () => {
  expect(sameChord([1, 4, 0, 2], [4, 4, 4, 2])).toBe(true) // E
  expect(sameChord([3, 3, 3, 1], [0, 3, 3, 1])).toBe(true) // Eb
  for (const a of TEST_CHORDS) for (const b of TEST_CHORDS) expect(sameChord(CHORDS[a], CHORDS[b]), `${a} ${b}`).toBe(a === b)
})

it('gives most of the marks for the right chord', () => {
  expect(barMarks([{ onTime: true, right: true }, { onTime: true, right: true }], 15)).toBeCloseTo(15)
  expect(barMarks([{ onTime: false, right: true }, { onTime: true, right: false }], 10)).toBeCloseTo(5)
  expect(totalOf({ name: 20, place: 25, play: 25, change: 4.6 })).toBe(75)
})
