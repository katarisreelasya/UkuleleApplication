/** A pretend ukulele for the tests: plucked strings, made the same way every time */
import type { Take } from './rhythm'

export const RATE = 48000
export const OPEN = [67, 60, 64, 69]

/** The same "random" numbers every time */
export function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Adds a plucked string to `out`. `keep` nearer 0.5 rings longer; about 0.45 is a string being touched. */
export function string(out: Float32Array, at: number, midi: number, random: () => number, keep = 0.4975, volume = 0.3) {
  const period = RATE / (440 * 2 ** ((midi - 69) / 12)) - 0.5
  const whole = Math.floor(period)
  const part = period - whole
  const line = Float32Array.from({ length: whole + 2 }, () => random() * 2 - 1)
  let last = 0
  for (let i = 0; i < line.length; i++) last = line[i] = 0.5 * last + 0.5 * line[i]
  const y = new Float32Array(RATE * 3)
  y.set(line)
  for (let i = line.length; i < y.length; i++) y[i] = keep * (y[i - whole] * (1 - part) + y[i - whole - 1] + y[i - whole - 2] * part)
  const start = Math.round(at * RATE)
  for (let i = 0; i < y.length && start + i < out.length; i++) out[start + i] += y[i] * volume
}

const LEAD = 0.3

export interface Stroke { at: number; frets: (number | null)[]; volume?: number; muted?: boolean }

/** A take in which each string stops when it is struck again, as a real one does */
export function take(strokes: Stroke[], seconds: number, { seed = 1, delay = 0.06, wobble = 0.015, noise = 0.0008 } = {}): Take {
  const random = dice(seed)
  const length = Math.round((LEAD + seconds + 1) * RATE)
  const sound = Float32Array.from({ length }, () => (random() * 2 - 1) * noise)
  const lines = [0, 1, 2, 3].map(() => new Float32Array(length))
  for (const { at, frets, volume = 0.2, muted } of strokes) {
    const start = LEAD + delay + at + (random() * 2 - 1) * wobble
    frets.forEach((fret, s) => {
      if (fret === null) return
      const from = start + s * 0.012
      lines[s].fill(0, Math.round(from * RATE))
      string(lines[s], from, OPEN[s] + fret, random, muted ? 0.4 : 0.4975, volume)
    })
  }
  lines.forEach((line) => line.forEach((v, i) => { sound[i] += v }))
  return { sound, rate: RATE, floor: noise, lead: LEAD }
}
