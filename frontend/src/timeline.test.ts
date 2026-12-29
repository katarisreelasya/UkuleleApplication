import { describe, expect, it, vi } from 'vitest'
import { activeEventIndex, createCue, formatTime, moveLoop, stepNote, strumSlot } from './timeline'
import type { LessonEvent } from './types'

const event = (id: number, start: number, end: number): LessonEvent => ({
  id, start, end, chord: 'C', label: 'C', frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3],
  tip: '', confidence: 0.9, source: 'detected',
})
const events = [event(0, 0, 2), event(1, 2, 4), event(2, 4, 6)]

describe('activeEventIndex', () => {
  it.each([[0, 0], [1.99, 0], [2, 1], [4.5, 2], [99, 2], [-1, -1]])('at %d s is %d', (time, index) => {
    expect(activeEventIndex(events, time)).toBe(index)
  })
  it('copes with an empty lesson', () => expect(activeEventIndex([], 1)).toBe(-1))
})

describe('strumSlot', () => {
  const beats = [1, 2, 3, 4, 5]
  it.each([[1, 0], [1.6, 1], [2, 2], [4.7, 7], [5, 0], [5.6, 1]])('at %d s is %d', (time, slot) => {
    expect(strumSlot(beats, time, 1)).toBe(slot)
  })
  it('restarts the bar when the chord changes', () => {
    expect(strumSlot(beats, 3, 3)).toBe(0)
    expect(strumSlot(beats, 4.5, 3)).toBe(3)
  })
  it('counts an opening beat the tracker missed', () => {
    expect(strumSlot(beats, 0, 0)).toBe(0)
    expect(strumSlot(beats, 0.6, 0)).toBe(1)
    expect(strumSlot(beats, 1, 0)).toBe(2)
  })
  it('waits through a longer lead-in', () => expect(strumSlot([3, 4, 5], 1, 0)).toBe(-1))
  it('needs two beats to know their length', () => expect(strumSlot([1], 2, 0)).toBe(-1))
})

describe('moveLoop', () => {
  it('starts from the whole song', () => {
    expect(moveLoop(null, 'start', 3, 10)).toEqual({ start: 3, end: 10 })
    expect(moveLoop(null, 'end', 3, 10)).toEqual({ start: 0, end: 3 })
  })
  it('never lets the ends cross', () => {
    expect(moveLoop({ start: 2, end: 4 }, 'start', 5, 10)).toEqual({ start: 5, end: 10 })
    expect(moveLoop({ start: 6, end: 8 }, 'end', 5, 10)).toEqual({ start: 0, end: 5 })
  })
})

it('formats time', () => {
  expect(formatTime(65.9)).toBe('1:05')
})

describe('createCue', () => {
  it('fires each item once, and again after a jump back', () => {
    const fire = vi.fn()
    const cue = createCue<number>((n) => n, fire)
    const items = [0, 1, 2]
    for (const now of [0, 0.05, 0.9, 0.95, 1]) cue(items, now, 1, true, false)
    expect(fire.mock.calls.map((c) => c[0])).toEqual([0, 1])
    cue(items, 0, 1, true, true)
    expect(fire).toHaveBeenLastCalledWith(0, 0, 0)
  })
  it('stays quiet while off and does not catch up afterwards', () => {
    const fire = vi.fn()
    const cue = createCue<number>((n) => n, fire)
    const items = [0, 1, 2]
    cue(items, 1.5, 1, false, false)
    cue(items, 1.6, 1, true, false)
    expect(fire).not.toHaveBeenCalled()
  })
})
it('steps through a tune, chords as one, and round a loop', () => {
  const tab = [0, 1, 1, 2, 3].map((start, i) => ({ start, end: start + 1, string: i % 4, fret: i }))
  expect([0, 1, 2, 3, 4].map((i) => stepNote(tab, i, 1))).toEqual([1, 3, 3, 4, null])
  expect([0, 1, 2, 3, 4].map((i) => stepNote(tab, i, -1))).toEqual([null, 0, 0, 2, 3])
  expect(stepNote(tab, 3, 1, { start: 1, end: 3 })).toBe(1)
  expect(stepNote(tab, 3, 1, { start: 1, end: 4 })).toBe(4)
})
