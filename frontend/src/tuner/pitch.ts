/** Hearing one plucked string, and deciding whether it is in tune. */

/** In the order they are tuned: G4, C4, E4, A4, with A at 440 Hz */
export const STRINGS = [
  { name: 'G', hertz: 391.995 },
  { name: 'C', hertz: 261.626 },
  { name: 'E', hertz: 329.628 },
  { name: 'A', hertz: 440 },
]

const LOWEST = 130 // Hz: an octave below the C string, for one that has gone very slack
const HIGHEST = 900
const QUIET = 0.004 // loudness below which there is nothing worth measuring
const CLARITY = 0.15 // how unlike a pure repeating wave a sound may be; lower is stricter

/** Pitch of a sound in Hz, or null if it is too quiet or has no clear pitch. (YIN algorithm) */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  let power = 0
  for (const s of samples) power += s * s
  if (Math.sqrt(power / samples.length) < QUIET) return null

  const longest = Math.min(Math.floor(sampleRate / LOWEST), samples.length >> 1)
  const shortest = Math.floor(sampleRate / HIGHEST)
  const width = samples.length - longest - 1

  // How different the sound is from itself, shifted by each possible period
  const difference = new Float32Array(longest + 2)
  let total = 0
  for (let shift = 1; shift <= longest + 1; shift++) {
    let sum = 0
    for (let i = 0; i < width; i++) {
      const d = samples[i] - samples[i + shift]
      sum += d * d
    }
    total += sum
    difference[shift] = total ? (sum * shift) / total : 1
  }

  // The first deep dip is the period. A later, deeper one would be an octave too low.
  for (let shift = shortest; shift <= longest; shift++) {
    if (difference[shift] >= CLARITY) continue
    while (shift < longest && difference[shift + 1] < difference[shift]) shift++
    const [a, b, c] = [difference[shift - 1], difference[shift], difference[shift + 1]]
    const bend = a - 2 * b + c
    return sampleRate / (shift + (bend ? (a - c) / (2 * bend) : 0))
  }
  return null
}

/** Distance from the target in cents. 100 cents is one fret; negative is too low. */
export const centsFrom = (hertz: number, target: number) => 1200 * Math.log2(hertz / target)

export const IN_TUNE = 6 // cents; smaller than most people can hear

export type Verdict = 'far-low' | 'low' | 'in-tune' | 'high' | 'far-high'

/** "far" means so far off that it may be the wrong string, and turning the peg could snap it. */
export function judge(cents: number): Verdict {
  if (cents < -150) return 'far-low'
  if (cents < -IN_TUNE) return 'low'
  if (cents <= IN_TUNE) return 'in-tune'
  return cents <= 150 ? 'high' : 'far-high'
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[sorted.length >> 1]
}
