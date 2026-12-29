import { expect, it } from 'vitest'
import { planCalls, type Speed } from './calls'
import type { TabNote } from './types'

const tune = (...notes: [start: number, string: number, fret: number, slide?: number][]): TabNote[] =>
  notes.map(([start, string, fret, slide]) => ({ start, end: start + 0.3, string, fret, slide }))
const length = (word: string, speed: Speed) => (/^[GCEA]|^to/.test(word) ? 0.4 : 0.3) * (speed === 'clear' ? 1 : 0.6)
const said = (calls: ReturnType<typeof planCalls>) => calls.map((c) => c.words.join(' '))

it('ends each call just before its note, naming the string when it changes', () => {
  const calls = planCalls(tune([2, 3, 5], [3, 3, 4], [4, 2, 0], [8, 2, 2, 4]), 1, null, length)
  expect(said(calls)).toEqual(['A5', '4', 'E0', 'E2 to4'])
  expect(calls.map((c) => +c.at.toFixed(2))).toEqual([1.45, 2.55, 3.45, 7.05])
  expect(calls.every((c) => c.speed === 'clear')).toBe(true)
})
it('leaves the same real time at half speed', () => {
  const [call] = planCalls(tune([2, 3, 5]), 0.5, null, length)
  expect(call.at).toBeCloseTo(2 - (0.15 + 0.4) * 0.5)
})
it('never talks over itself, and says every note that leaves room for it', () => {
  const run = (gap: number) => planCalls(tune(...Array.from({ length: 30 }, (_, i): [number, number, number] => [1 + i * gap, 3, i % 9])), 1, null, length)
  for (const gap of [0.5, 0.25, 0.2, 0.1]) {
    const calls = run(gap)
    calls.slice(1).forEach((c, i) => expect(c.at).toBeGreaterThanOrEqual(calls[i].at + length(calls[i].words[0], calls[i].speed) - 1e-6))
  }
  expect(run(0.2)).toHaveLength(30)
  expect(run(0.1).length).toBeGreaterThan(5)
})
it('calls the first note again before a loop comes round', () => {
  const calls = planCalls(tune([0.5, 3, 1], [2, 3, 5], [3, 3, 7], [5, 3, 9]), 1, { start: 2, end: 4 }, length)
  expect(calls.map((c) => [c.words[0], +c.at.toFixed(2)])).toEqual([['A5', 1.45], ['7', 2.55], ['5', 3.55]])
})
