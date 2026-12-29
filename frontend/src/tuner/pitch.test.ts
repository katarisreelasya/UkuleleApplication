import { describe, expect, it } from 'vitest'
import { centsFrom, detectPitch, judge, median, STRINGS } from './pitch'

/** A string-like tone: overtones, some louder than the note itself, plus hiss */
function tone(hertz: number, sampleRate: number, volume = 0.2, hiss = 0.01) {
  let seed = 1
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  return Float32Array.from({ length: 4096 }, (_, i) => {
    const t = (2 * Math.PI * hertz * i) / sampleRate
    const wave = 0.6 * Math.sin(t) + 0.8 * Math.sin(2 * t + 1) + 0.4 * Math.sin(3 * t + 2) + 0.2 * Math.sin(4 * t)
    return volume * (wave + hiss * random())
  })
}

describe('detectPitch', () => {
  const cases = STRINGS.flatMap((s) =>
    [-300, -40, -5, 0, 5, 40, 150].flatMap((cents) => [44100, 48000].map((rate) => [s.name, cents, rate, s.hertz] as const)),
  )
  it.each(cases)('hears %s when it is %d cents off, at %d Hz sampling', (_, cents, rate, hertz) => {
    const heard = detectPitch(tone(hertz * 2 ** (cents / 1200), rate), rate)
    expect(Math.abs(centsFrom(heard!, hertz) - cents)).toBeLessThan(2)
  })
  it('hears a quiet string through hiss', () => {
    expect(Math.abs(centsFrom(detectPitch(tone(440, 48000, 0.02, 0.1), 48000)!, 440))).toBeLessThan(3)
  })
  it('ignores silence and noise', () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull()
    expect(detectPitch(tone(440, 48000, 0.0001), 48000)).toBeNull()
    expect(detectPitch(tone(0, 48000, 0.2, 5), 48000)).toBeNull()
  })
})

it.each([[-400, 'far-low'], [-20, 'low'], [-6, 'in-tune'], [0, 'in-tune'], [6, 'in-tune'], [20, 'high'], [200, 'far-high']])(
  'judges %d cents as %s', (cents, verdict) => expect(judge(cents)).toBe(verdict),
)

it('takes the middle reading, so one bad one does not move the needle', () => {
  expect(median([1, 2, 900, 3, 2])).toBe(2)
})
