import type { LessonEvent, Loop, TabNote } from './types'

/** Index of the last item starting at or before `time`, or -1. */
export function lastStarted<T>(items: T[], startOf: (item: T) => number, time: number): number {
  let low = 0
  let high = items.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (startOf(items[middle]) <= time) low = middle + 1
    else high = middle
  }
  return low - 1
}

export function activeEventIndex(events: LessonEvent[], time: number): number {
  return lastStarted(events, (e) => e.start, time)
}

export function beatIndex(beats: number[], time: number): number {
  return lastStarted(beats, (b) => b, time)
}

/** Position of beat `index` in its bar, 0 to 3. Beat trackers do not say which beat is "one",
 *  so bars are counted from the start of the current chord. */
export function beatInBar(beats: number[], index: number, chordStart: number): number {
  const first = beatIndex(beats, chordStart + 0.01)
  return (((index - first) % 4) + 4) % 4
}

/** Start and length of beat `index`. The tracker often misses the opening beat, so -1 is
 *  allowed and means the one before the first it found. */
function beatSpan(beats: number[], index: number) {
  const start = index < 0 ? 2 * beats[0] - beats[1] : beats[index]
  const length = index + 1 < beats.length ? beats[index + 1] - start : start - beats[index - 1]
  return { start, length }
}

/** Which of the eight half-beat slots `time` falls in, or -1 before the music's beat. */
export function strumSlot(beats: number[], time: number, chordStart: number): number {
  if (beats.length < 2) return -1
  const i = beatIndex(beats, time)
  const { start, length } = beatSpan(beats, i)
  if (time < start - 0.05) return -1
  const secondHalf = (time - start) / length >= 0.5
  return beatInBar(beats, i, chordStart) * 2 + (secondHalf ? 1 : 0)
}

/** Move one end of the loop, dropping the other end if the two would cross. */
export function moveLoop(loop: Loop | null, edge: 'start' | 'end', time: number, duration: number): Loop {
  const current = loop ?? { start: 0, end: duration }
  if (edge === 'start') return { start: time, end: current.end > time ? current.end : duration }
  return { start: current.start < time ? current.start : 0, end: time }
}

/** The note before or after, taking notes plucked together as one. Goes round inside a loop. Null at either end. */
export function stepNote(tab: TabNote[], index: number, by: 1 | -1, loop: Loop | null = null): number | null {
  const { start } = tab[index]
  let next = by === 1 ? tab.findIndex((n) => n.start > start) : tab.findLastIndex((n) => n.start < start)
  if (loop && by === 1 && (next < 0 || tab[next].start >= loop.end)) next = tab.findIndex((n) => n.start >= loop.start && n.start < loop.end)
  return next < 0 ? null : next
}

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

const LOOKAHEAD = 0.12 // seconds of sound to schedule ahead, so a busy page never makes it late

/** Fires each item shortly before its time, once, however playback jumps about. */
export function createCue<T>(startOf: (item: T) => number, fire: (item: T, delay: number, index: number) => void) {
  let last = -1
  let known: T[] | null = null
  return (items: T[], now: number, rate: number, on: boolean, jumped: boolean) => {
    if (!on || jumped || items !== known) {
      known = items
      last = lastStarted(items, startOf, now - 0.001)
    }
    if (!on) return
    const upcoming = lastStarted(items, startOf, now + LOOKAHEAD * rate)
    for (let i = last + 1; i <= upcoming; i++) fire(items[i], (startOf(items[i]) - now) / rate, i)
    last = Math.max(last, upcoming)
  }
}
