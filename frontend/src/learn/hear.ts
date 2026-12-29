/**
 * Judges a chord from the microphone: the strum first, and one plucked string at a time if that was wrong.
 *
 * One strum can show that a chord is right, but not which string is wrong: in F, Am, A and D two strings play the very same note, and in C the
 * A string sits exactly on an overtone of the C string. Plucked in turn, each string is heard by itself, by taking
 * what was already ringing away from what sounds after the pluck.
 */
import { OPEN_MIDI } from '../sound'

const STRINGS = ['G', 'C', 'E', 'A']
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
export const pitchName = (midi: number) => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
const hertzOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const FFT = 32768
const HOP = 0.01 // seconds between looks at the loudness
const WINDOW = 0.2 // seconds of sound measured before and after the pluck
const SETTLE = 0.03 // the scrape of the finger, left out
/** Seconds needed after a pluck before it can be judged */
export const TAIL = 0.26
/** Seconds needed before it, to know what was already ringing */
export const HEAD = WINDOW + 0.02

const [LOWEST, HIGHEST] = [59, 80] // a semitone under the open C string, to the A string's 11th fret
const OVERTONES = 6

const COS = new Float64Array(FFT / 2)
const SIN = new Float64Array(FFT / 2)
for (let i = 0; i < FFT / 2; i++) {
  COS[i] = Math.cos((-2 * Math.PI * i) / FFT)
  SIN[i] = Math.sin((-2 * Math.PI * i) / FFT)
}

/** In place, for FFT samples */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1
    const step = n / len
    for (let i = 0; i < n; i += len) {
      for (let k = i, w = 0; k < i + half; k++, w += step) {
        const bRe = re[k + half] * COS[w] - im[k + half] * SIN[w]
        const bIm = re[k + half] * SIN[w] + im[k + half] * COS[w]
        re[k + half] = re[k] - bRe
        im[k + half] = im[k] - bIm
        re[k] += bRe
        im[k] += bIm
      }
    }
  }
}

/** How strong each frequency is in a stretch of sound. Bins are rate / FFT apart. */
function spectrum(samples: Float32Array, start: number, length: number) {
  const re = new Float64Array(FFT)
  const im = new Float64Array(FFT)
  for (let i = 0; i < length; i++) re[i] = (samples[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / length))
  fft(re, im)
  const strength = new Float64Array(FFT / 2)
  for (let i = 0; i < FFT / 2; i++) strength[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]) / length
  return strength
}

export function loudness(samples: Float32Array, start = 0, end = samples.length) {
  let sum = 0
  for (let i = start; i < end; i++) sum += samples[i] ** 2
  return Math.sqrt(sum / Math.max(1, end - start))
}

const APART = 0.11 // seconds between two plucks, at the least

/** Where the next pluck starts, looking from `from`, or -1. `floor` is the loudness of the quiet room. */
export const findPluck = (samples: Float32Array, rate: number, floor: number, from = 0) => findPlucks(samples, rate, floor, from, 1)[0] ?? -1

/** Where every pluck or strum starts, or the first `most` of them */
export function findPlucks(samples: Float32Array, rate: number, floor: number, from = 0, most = Infinity): number[] {
  const hop = Math.round(rate * HOP)
  // Differences between neighbouring samples bring out the scratch of a pluck over strings that only ring
  const edge: number[] = []
  const level: number[] = []
  for (let start = 1; start + hop <= samples.length; start += hop) {
    let sum = 0
    for (let i = start; i < start + hop; i++) sum += (samples[i] - samples[i - 1]) ** 2
    edge.push(sum / hop)
    level.push(loudness(samples, start, start + hop))
  }
  const quiet = Math.max(0.002, floor * 3)
  const found: number[] = []
  for (let i = Math.max(5, Math.ceil(from / hop)); i + 2 < edge.length && found.length < most; i++) {
    const before = (edge[i - 5] + edge[i - 4] + edge[i - 3] + edge[i - 2] + edge[i - 1]) / 5
    const after = (edge[i] + edge[i + 1] + edge[i + 2]) / 3
    const louder = Math.max(level[i], level[i + 1], level[i + 2])
    if (louder > quiet && after > before * 3 && edge[i] > before * 1.5) {
      found.push(i * hop)
      i += Math.round(APART / HOP) - 1
    }
  }
  return found
}

export interface Heard {
  /** The note in semitones, as a whole number, and how far off it the string is */
  midi: number
  cents: number
  /** 0 to 1: how much of the sound belongs to that note. A buzz, a thud or noise lowers it. */
  clear: number
  /** How far the note has dropped from the first moment of the pluck, in decibels. A touched string dies at once. */
  faded: number
}

/** The note that one pluck added to whatever was ringing */
export function hearPluck(samples: Float32Array, rate: number, onset: number): Heard | null {
  const length = Math.round(rate * WINDOW)
  const before = spectrum(samples, Math.max(0, onset - length - Math.round(rate * 0.01)), length)
  const settled = onset + Math.round(rate * SETTLE)
  const early = spectrum(samples, settled, length)
  // The first moment, less what was ringing. The pluck may be marked a hundredth of a second early.
  const strike = loudness(samples, onset, onset + Math.round(rate * 0.04)) ** 2 - loudness(samples, Math.max(0, onset - Math.round(rate * 0.05)), Math.max(1, onset - Math.round(rate * 0.01))) ** 2
  const added = early.map((v, i) => Math.max(0, v - before[i]))
  const bin = rate / FFT
  const at = (spec: Float64Array, hertz: number) => {
    const x = hertz / bin
    const i = Math.floor(x)
    return spec[i] + (spec[i + 1] - spec[i]) * (x - i)
  }

  let best = { score: 0, pitch: 0 }
  for (let pitch = LOWEST - 0.5; pitch <= HIGHEST + 0.5; pitch += 0.04) {
    const f = hertzOf(pitch)
    let [odd, all] = [0, 0]
    for (let h = 1; h <= OVERTONES; h++) {
      const a = Math.sqrt(at(added, f * h)) // the root keeps one strong overtone from deciding alone
      all += a
      if (h % 2) odd += a
    }
    // With only its even overtones there, the true note is an octave higher
    const score = odd < all * 0.3 ? all * 0.6 : all
    if (score > best.score) best = { score, pitch }
  }
  if (!best.score) return null

  const f = hertzOf(best.pitch)
  let [total, own] = [0, 0]
  for (let i = Math.round(200 / bin); i < 5000 / bin; i++) {
    const hertz = i * bin
    const h = Math.round(hertz / f)
    const mine = h >= 1 && Math.abs(hertz - h * f) < 12 + h * 2
    total += added[i] ** 2
    if (!mine) continue
    own += added[i] ** 2
  }
  const midi = Math.round(best.pitch)
  return { midi, cents: Math.round((best.pitch - midi) * 100), clear: own / (total || 1), faded: 10 * Math.log10(Math.max(strike, 1e-12) / ((own * bin * 2 * WINDOW * 8) / 3 + 1e-20)) }
}

/** good; soft is close enough to count for half; bad is shown in red */
export type Grade = 'good' | 'soft' | 'bad'
export interface Result {
  grade: Grade
  /** What went wrong and what to try. The microphone cannot see fingers, so it only ever suggests. */
  note: string
}

// From two real recordings, 79 plucks: the clean ones were nearly all above 0.65 clear and none had faded past 19 dB
// The limits are looser than that, as a beginner's strings are seldom so clean
const [MUTED, BUZZING] = [0.2, 0.45] // of `clear`
const [SHORT, TOUCHED] = [24, 28] // decibels faded
const OUT_OF_TUNE = 45 // cents
const NEXT_FRET = 60 // cents: from here on it is taken for another fret

export const NOT_HEARD: Result = { grade: 'bad', note: 'I did not hear this string. Pluck it on its own, or move closer to the microphone.' }

/** Judge one string of a chord. `fret` is the one it should be held at. */
export function judgeString(string: number, fret: number, heard: Heard | null): Result {
  const target = OPEN_MIDI[string] + fret
  const touching = fret ? 'Press a little firmer, close behind the fret, and check that no other finger touches it.' : 'Another finger may be touching it. Curve your fingers more.'
  if (!heard || heard.clear < MUTED || heard.faded > TOUCHED) return { grade: 'bad', note: `This string sounds muted. ${touching}` }
  // A small body gives low notes little weight, so an octave above is still the same note
  const off = (heard.midi - target) * 100 + heard.cents
  const right = Math.abs(off) < NEXT_FRET || heard.midi === target + 12
  if (!right) {
    const at = heard.midi - OPEN_MIDI[string]
    const name = pitchName(heard.midi)
    if (at < 0) return { grade: 'bad', note: `I heard ${name}, which is lower than this string can go. Was it another string, or is it out of tune?` }
    if (at > 9) return { grade: 'bad', note: `I heard ${name}, not ${pitchName(target)}. Was it another string?` }
    const place = (f: number) => (f ? `fret ${f}` : 'the open string')
    return {
      grade: 'bad',
      note: `I heard ${name}, which is ${place(at)}. It should be ${pitchName(target)}, ${place(fret)}. ${
        !fret ? 'Lift any finger off this string.' : at === 0 ? 'Your finger may not be pressing this string.' : 'Check your finger placement.'
      }`,
    }
  }
  if (heard.faded > SHORT) return { grade: 'soft', note: `The right note, but it dies away quickly. ${touching}` }
  if (heard.clear < BUZZING) return { grade: 'soft', note: `The right note, but not clean. ${fret ? 'It may be buzzing: press a little firmer, close behind the fret.' : 'A finger may be brushing it.'}` }
  if (Math.abs(off) < NEXT_FRET && Math.abs(off) > OUT_OF_TUNE) {
    return { grade: 'soft', note: `The right fret, but the string is a little ${off < 0 ? 'low' : 'high'}. Check it in the tuner${off > 0 && fret ? ', and do not press too hard' : ''}.` }
  }
  return { grade: 'good', note: 'Correct note' }
}

// Power of a note that does not belong, next to the loudest that does. In ten real, right strums it stayed below
// 0.001. In simulated ones with a string one fret off it was 0.013 or more.
const STRANGER = 0.01

/** Judge the whole chord strummed at once: whether nearly all of the sound belongs to its notes, and each is there */
export function judgeStrum(samples: Float32Array, rate: number, onset: number, frets: number[]): Result {
  const length = Math.round(rate * 0.35)
  const sound = spectrum(samples, onset + Math.round(rate * 0.06), length)
  const bin = rate / FFT
  const notes = frets.map((f, s) => hertzOf(OPEN_MIDI[s] + f))
  let [total, own] = [0, 0]
  const peaks = notes.map(() => 0)
  let stranger = 0
  for (let i = Math.round(200 / bin); i < 3000 / bin; i++) {
    const hertz = i * bin
    const power = sound[i] ** 2
    total += power
    let mine = false
    notes.forEach((f, n) => {
      const h = Math.round(hertz / f)
      if (h < 1 || h > OVERTONES || Math.abs(1200 * Math.log2(hertz / (h * f))) > NEXT_FRET) return
      mine = true
      if (h === 1) peaks[n] = Math.max(peaks[n], power)
    })
    if (mine) own += power
    else if (hertz < 800) stranger = Math.max(stranger, power)
  }
  const loudest = Math.max(...peaks)
  const missing = peaks.findIndex((p) => p < loudest * 0.001)
  if (own / (total || 1) < 0.6 || stranger > loudest * STRANGER) return { grade: 'bad', note: 'The strum did not match the chord. Keep every finger down while you strum.' }
  if (missing >= 0) return { grade: 'bad', note: `The ${STRINGS[missing]} string was hard to hear in the strum. Make sure you strum all four strings.` }
  return { grade: 'good', note: 'All four strings sounded together' }
}

/** Whether several strings were played at once, rather than one */
export function isStrum(samples: Float32Array, rate: number, onset: number): boolean {
  const length = Math.round(rate * WINDOW)
  const before = spectrum(samples, Math.max(0, onset - length - Math.round(rate * 0.01)), length)
  const sound = spectrum(samples, onset + Math.round(rate * SETTLE), length)
  const bin = rate / FFT
  const [from, to] = [Math.round(240 / bin), Math.round(640 / bin)] // where the lowest tone of every string lies
  const added = sound.slice(from, to).map((v, i) => (v > before[from + i] * 1.2 ? v : 0)) // what only rings on gets quieter
  const loudest = Math.max(...added)
  const tones: number[] = []
  for (;;) {
    const i = added.reduce((best, v, j) => (v > added[best] ? j : best), 0)
    if (added[i] < loudest * 0.15 || !loudest) break
    const hertz = (from + i) * bin
    if (!tones.some((t) => Math.abs(hertz - 2 * t) < 15 || Math.abs(t - 2 * hertz) < 15)) tones.push(hertz)
    for (let j = Math.max(0, i - Math.round(18 / bin)); j < Math.min(added.length, i + 18 / bin); j++) added[j] = 0
  }
  return tones.length >= 2
}

/** What a strum that was right says about each string. Two strings on one note cannot be told apart. */
export function fromStrum(frets: number[]): Result[] {
  const notes = frets.map((f, s) => OPEN_MIDI[s] + f)
  return notes.map((note, s) => {
    const twin = notes.findIndex((n, i) => i !== s && (n === note || n === note - 12))
    return { grade: 'good', note: twin < 0 ? 'Right note in the strum' : `Sounds right together with the ${STRINGS[twin]} string` }
  })
}

/** Out of 100: 20 for each string, and 20 for the strum. */
export const scoreOf = (results: Result[]) => Math.round((results.reduce((sum, r) => sum + { good: 1, soft: 0.5, bad: 0 }[r.grade], 0) / 5) * 100)
/** Lets one string, or the strum, go wrong. A wrong fret usually spoils both, which is too much. */
export const PASS = 70
