import { describe, expect, it } from 'vitest'
import { findPluck, fromStrum, HEAD, hearPluck, isStrum, judgeString, judgeStrum, PASS, scoreOf, TAIL, type Result } from './hear'

const RATE = 48000
const OPEN = [67, 60, 64, 69]
const CHORDS: Record<string, number[]> = {
  C: [0, 0, 0, 3], Am: [2, 0, 0, 0], F: [2, 0, 1, 0], G: [0, 2, 3, 2], A: [2, 1, 0, 0], Em: [0, 4, 3, 2], D: [2, 2, 2, 0], Gm: [0, 2, 3, 1],
}

/** The same "random" numbers every time */
function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Adds a plucked string to `out`. `keep` nearer 0.5 rings longer; about 0.45 is a string being touched. */
function string(out: Float32Array, at: number, midi: number, random: () => number, keep = 0.4975, volume = 0.3) {
  const period = RATE / (440 * 2 ** ((midi - 69) / 12)) - 0.5
  const whole = Math.floor(period)
  const part = period - whole
  const line = Float32Array.from({ length: whole + 2 }, () => random() * 2 - 1)
  let last = 0
  for (let i = 0; i < line.length; i++) last = line[i] = 0.5 * last + 0.5 * line[i]
  const y = new Float32Array(RATE * 3)
  y.set(line)
  for (let i = line.length; i < y.length; i++) {
    const read = (d: number) => y[i - d]
    const x = read(whole) * (1 - part) + read(whole + 1) * part
    const x2 = (read(whole + 1) ?? 0) * (1 - part) + (read(whole + 2) ?? 0) * part
    y[i] = keep * (x + x2)
  }
  const start = Math.round(at * RATE)
  for (let i = 0; i < y.length && start + i < out.length; i++) out[start + i] += y[i] * volume
}

interface Take { frets: number[]; muted?: number; skipped?: number; cents?: number; noise?: number; gap?: number; seed?: number }

/** Plays the strings in turn, as the chord check asks, and judges each against `chord` */
function check(chord: string, { frets, muted, skipped, cents = 0, noise = 0.0005, gap = 0.7, seed = 1 }: Take): Result[] {
  const random = dice(seed)
  const sound = Float32Array.from({ length: RATE * 5 }, () => (random() * 2 - 1) * noise)
  frets.forEach((fret, s) => {
    if (s !== skipped) string(sound, 0.5 + s * gap, OPEN[s] + fret + cents / 100, random, s === muted ? 0.42 : 0.4975)
  })
  return frets.map((_, s) => {
    const from = Math.round((0.5 + s * gap - HEAD - 0.05) * RATE)
    const part = sound.slice(from, from + Math.round((HEAD + 0.15 + TAIL) * RATE))
    const onset = findPluck(part, RATE, noise, Math.round(HEAD * RATE))
    if (onset < 0) return { grade: 'bad', note: 'nothing' }
    return judgeString(s, CHORDS[chord][s], hearPluck(part, RATE, onset))
  })
}
const grades = (results: Result[]) => results.map((r) => r.grade).join(' ')

describe.each(Object.entries(CHORDS))('%s', (name, frets) => {
  it('is right when it is played right, in tune or a little out', () => {
    for (const cents of [0, 15, -15]) for (const seed of [1, 2, 3]) expect(grades(check(name, { frets, cents, seed })), `${cents} ${seed}`).toBe('good good good good')
  })
  it('is right in a room that is not quite silent, and played faster', () => {
    expect(grades(check(name, { frets, noise: 0.004, gap: 0.5 }))).toBe('good good good good')
  })
  it('forgives a ukulele that is a good deal out of tune', () => {
    for (const cents of [40, -40]) expect(grades(check(name, { frets, cents })), `${cents}`).toBe('good good good good')
  })
  it('names only the string that is one fret off', () => {
    for (let s = 0; s < 4; s++) for (const by of [1, -1]) {
      if (frets[s] + by < 0) continue
      const played = frets.map((f, i) => (i === s ? f + by : f))
      const results = check(name, { frets: played })
      expect(grades(results), `string ${s} by ${by}`).toBe([0, 1, 2, 3].map((i) => (i === s ? 'bad' : 'good')).join(' '))
      expect(results[s].note).toContain(played[s] ? `fret ${played[s]}` : 'the open string')
    }
  })
  it('names only the string that is muted', () => {
    for (let s = 0; s < 4; s++) {
      const results = check(name, { frets, muted: s })
      expect(grades(results), `string ${s}`).toBe([0, 1, 2, 3].map((i) => (i === s ? 'bad' : 'good')).join(' '))
      expect(results[s].note).toContain('muted')
    }
  })
  it('notices a string that is not played', () => {
    for (let s = 0; s < 4; s++) expect(check(name, { frets, skipped: s })[s].note, `string ${s}`).toBe('nothing')
  })

  const notes = (played: number[]) => [...new Set(played.map((f, s) => OPEN[s] + f))].sort().join()
  const strumOf = (played: number[], muted = -1) => {
    const random = dice(5)
    const sound = Float32Array.from({ length: RATE * 1.5 }, () => (random() - 0.5) * 0.001)
    played.forEach((f, s) => { if (s !== muted) string(sound, 0.4 + s * 0.015, OPEN[s] + f, random) })
    return [sound, RATE, findPluck(sound, RATE, 0.0005)] as const
  }
  const strummed = (played: number[], muted?: number) => judgeStrum(...strumOf(played, muted), frets).grade
  it('is wrong when one string of the strum is a fret off, or open', () => {
    for (let s = 0; s < 4; s++) for (const fret of [frets[s] + 1, frets[s] - 1, 0]) {
      const played = frets.map((f, i) => (i === s ? fret : f))
      // Em with an open E string has the very same notes: only G and E change places
      if (fret < 0 || notes(played) === notes(frets)) continue
      expect(strummed(played), `string ${s} at ${fret}`).toBe('bad')
    }
  })
  it('is wrong when a string is missing from the strum, unless another plays the same note', () => {
    fromStrum(frets).forEach(({ note }, s) => { if (note === 'Right note in the strum') expect(strummed(frets, s), `string ${s}`).toBe('bad') })
  })
  it('tells a strum from a single string', () => {
    expect(isStrum(...strumOf(frets))).toBe(true)
    const random = dice(7)
    frets.forEach((f, s) => {
      const sound = Float32Array.from({ length: RATE * 1.5 }, () => (random() - 0.5) * 0.001)
      string(sound, 0.4, OPEN[s] + f, random)
      expect(isStrum(sound, RATE, findPluck(sound, RATE, 0.0005)), `string ${s}`).toBe(false)
      // and while the strum before it still rings
      const after = Float32Array.from({ length: RATE * 3 }, () => (random() - 0.5) * 0.001)
      frets.forEach((g, i) => string(after, 0.2, OPEN[i] + g, random))
      string(after, 2.1, OPEN[s] + f, random)
      const onset = findPluck(after, RATE, 0.0005, RATE * 1.9)
      expect(onset, `string ${s} is heard over the strum`).toBeGreaterThan(0)
      expect(isStrum(after, RATE, onset), `string ${s} after a strum`).toBe(false)
    })
  })
  it('is told from other chords when it is strummed', () => {
    expect(strummed(frets)).toBe('good')
    const wrong = Object.entries(CHORDS).filter(([other]) => other !== name).map(([other, played]) => [other, strummed(played)])
    expect(wrong.filter(([, grade]) => grade === 'good')).toEqual([])
  })
})

it('gives half marks, not none, for strings that are not quite clean', () => {
  const heard = { midi: 60, cents: 0, clear: 1, faded: 5 }
  const grade = (change: Partial<typeof heard>) => judgeString(1, 0, { ...heard, ...change }).grade
  expect([{ clear: 0.5 }, { faded: 22 }, { cents: 40 }].map(grade)).toEqual(['good', 'good', 'good'])
  expect([{ clear: 0.3 }, { faded: 26 }, { cents: 49 }, { midi: 61, cents: -45 }].map(grade)).toEqual(['soft', 'soft', 'soft', 'soft'])
  expect([{ clear: 0.1 }, { faded: 31 }, { midi: 61 }, { midi: 61, cents: -30 }].map(grade)).toEqual(['bad', 'bad', 'bad', 'bad'])
})

it('passes with one thing wrong, but not two', () => {
  const good: Result = { grade: 'good', note: '' }
  expect(scoreOf([good, good, good, good, good])).toBe(100)
  expect(scoreOf([good, good, good, good, { ...good, grade: 'soft' }])).toBe(90)
  expect(scoreOf([good, good, good, good, { ...good, grade: 'bad' }])).toBe(80)
  expect(80).toBeGreaterThanOrEqual(PASS)
  expect(scoreOf([good, good, good, { ...good, grade: 'bad' }, { ...good, grade: 'bad' }])).toBeLessThan(PASS)
})
