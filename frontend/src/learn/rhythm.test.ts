import { describe, expect, it } from 'vitest'
import { take, type Stroke } from './pretend'
import { fit, judgeChanges, judgeJam, judgeStrumming, type Due } from './rhythm'

const [Am, C, F, G] = [[2, 0, 0, 0], [0, 0, 0, 3], [2, 0, 1, 0], [0, 2, 3, 2]]
const due = (pattern: string, slot: number): Due[] => [...pattern].flatMap((c, i): Due[] => (c === '-' ? [] : [{
  at: i * slot, name: c === 'U' ? 'Upstroke' : 'Downstroke', force: c === 'A' ? 2 : c === 's' ? 0 : 1, muted: c === 'X',
}]))
const VOLUME: Record<string, number> = { A: 0.32, s: 0.12 }
const play = (pattern: string, slot: number, frets = C): Stroke[] => [...pattern].flatMap((c, i) => (c === '-' ? [] : [{ at: i * slot, frets, volume: VOLUME[c], muted: c === 'X' }]))
const grades = (v: { results: { grade: string }[] }) => v.results.map((r) => r.grade[0]).join('')

describe('strumming', () => {
  it.each([['D-D-D-D-D-D-D-D-', 0.375], ['D-DU-UDUD-DU-UDU', 0.4], ['DUDUDUDUDUDUDUDU', 0.3], ['DUDDUDDUDDUD', 1 / 3]])('hears %s', (pattern, slot) => {
    for (const seed of [1, 2, 3]) {
      const verdict = judgeStrumming(take(play(pattern, slot), pattern.length * slot, { seed }), due(pattern, slot))
      expect(verdict.score, verdict.advice).toBeGreaterThanOrEqual(95)
    }
  })
  it('names the stroke that is missing', () => {
    const verdict = judgeStrumming(take(play('D-D---D-D-D-D-D-', 0.375), 6), due('D-D-D-D-D-D-D-D-', 0.375))
    expect(grades(verdict)).toBe('ggbggggg')
    expect(verdict.advice).toContain('did not hear')
  })
  it('follows someone who drifts a little from the tempo, or whose sound comes late', () => {
    for (const pace of [0.95, 1.05]) for (const delay of [0, 0.25]) {
      const verdict = judgeStrumming(take(play('D-D-D-D-D-D-D-D-', 0.375 * pace), 6.4, { delay }), due('D-D-D-D-D-D-D-D-', 0.375))
      expect(verdict.score, `${pace} ${delay}`).toBeGreaterThanOrEqual(90)
    }
  })
  it('does not pass another rhythm, or silence', () => {
    expect(judgeStrumming(take(play('D---D---D---D---', 0.375), 6), due('D-D-D-D-D-D-D-D-', 0.375)).score).toBeLessThan(70)
    expect(judgeStrumming(take(play('D-D-D-D-D-D-D-D-', 0.5), 8), due('DUDDUDDUDDUD', 0.5)).score).toBeLessThan(70)
    expect(judgeStrumming(take([], 6), due('D-D-D-D-D-D-D-D-', 0.375)).score).toBe(0)
  })
  it('hears accents, and the lack of them', () => {
    const pattern = 'A-s-s-s-A-s-s-s-'
    expect(judgeStrumming(take(play(pattern, 0.375), 6), due(pattern, 0.375)).score).toBeGreaterThanOrEqual(95)
    const flat = judgeStrumming(take(play('D-D-D-D-D-D-D-D-', 0.375), 6), due(pattern, 0.375))
    expect(flat.results[0].grade).toBe('bad')
    expect(flat.score).toBeLessThan(70)
    expect(judgeStrumming(take(play('s-A-s-A-s-A-s-A-', 0.375), 6), due(pattern, 0.375)).score).toBeLessThan(60)
  })
  it('hears soft, normal and strong bars', () => {
    const pattern = 's-s-s-s-D-D-D-D-A-A-A-A-'
    expect(judgeStrumming(take(play(pattern, 0.375), 9), due(pattern, 0.375)).score).toBeGreaterThanOrEqual(95)
  })
  it('hears which strums are muted', () => {
    const pattern = 'D-X-D-X-D-X-D-X-'
    expect(judgeStrumming(take(play(pattern, 0.35), 6), due(pattern, 0.35)).score).toBeGreaterThanOrEqual(95)
    const ringing = judgeStrumming(take(play('D-D-D-D-D-D-D-D-', 0.35), 6), due(pattern, 0.35))
    expect(grades(ringing)).toBe('gbgbgbgb')
    expect(ringing.advice).toContain('muted')
  })
})

describe('free playing', () => {
  const MAJOR = [0, 2, 4, 5, 7, 9, 11]
  const SPOTS = [[1, 0], [2, 0], [2, 3], [3, 0], [2, 1], [1, 2], [3, 2], [3, 3]]
  const melody = (spots: number[][], gap: number, seconds: number): Stroke[] => Array.from({ length: Math.floor(seconds / gap) }, (_, i) => {
    const [string, fret] = spots[(i * 3) % spots.length]
    return { at: i * gap, frets: [0, 1, 2, 3].map((s) => (s === string ? fret : null)) }
  })
  it('passes any melody made of the scale', () => {
    expect(judgeJam(take(melody(SPOTS, 0.857, 12), 12), MAJOR, 0.857, 12).score).toBeGreaterThan(90)
  })
  it('counts notes from outside it without failing the rest', () => {
    const { played, score } = judgeJam(take(melody([[1, 0], [1, 1], [2, 0], [2, 2]], 0.857, 12), 12), MAJOR, 0.857, 12)
    expect(played.filter((p) => p.inside).length / played.length).toBeCloseTo(0.5, 1)
    expect(score).toBeLessThan(80)
  })
  it('wants more than a few notes', () => {
    expect(judgeJam(take(melody(SPOTS, 0.8, 2), 12), MAJOR, 0.8, 12).score).toBe(0)
  })
  it('notices when the melody breaks off', () => {
    expect(judgeJam(take(melody(SPOTS, 0.8, 5), 14), MAJOR, 0.8, 14).parts[3].score).toBeLessThan(60)
  })
})

it('hears chord changes that are right and in time', () => {
  const shapes = [Am, F, C, G]
  const bars = (played: number[][]) => played.flatMap((frets, bar) => [0, 1, 2, 3].map((b) => ({ at: bar * 4 + b, frets })))
  expect(judgeChanges(take(bars(shapes), 16), shapes, 1)).toEqual(shapes.map(() => ({ onTime: true, right: true })))
  expect(judgeChanges(take(bars([Am, F, F, G]), 16), shapes, 1).map((v) => v.right)).toEqual([true, true, false, true])
  const late = bars(shapes).filter((s) => s.at !== 8)
  expect(judgeChanges(take(late, 16), shapes, 1).map((v) => v.onTime)).toEqual([true, true, false, true])
})

it('fits hits to what was due without shifting by a whole stroke', () => {
  const { hits, extra } = fit([0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5, 2])
  expect(hits).toEqual([-1, 0, 1, 2, 3])
  expect(extra).toBe(0)
})
