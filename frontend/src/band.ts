/** A small backing band, made as it plays: tabla or a drum kit, a bass on the root of the chord, a soft pad, and for tunes a tanpura */
import { audioContext, mixer, OPEN_MIDI } from './sound'
import type { Chord } from './types'

/** Slots of the bar at which each plays. The bass plays the root, or the fifth above it where `fifth` has the slot. */
interface Groove { kick: number[]; snare: number[]; hat: number[]; bass: number[]; fifth: number[]; loud?: number; /** The stroke of the tabla in each slot */ tabla?: Bol[]; /** The tanpura's drone, under tunes without chords */ drone?: boolean; /** Where the chord is picked out softly, in place of the pad */ comp?: number[] }

/** Strokes of the tabla. Na, Tin, Ti and Ka are played by one hand or the other alone; Dha is Na with the low Ge, and Dhin is Tin with it. */
type Bol = 'Dha' | 'Dhin' | 'Na' | 'Tin' | 'Ti' | 'Ge' | 'Ka' | ''
const bols = (words: string) => words.split(' ').map((w) => (w === '-' ? '' : w) as Bol)
// The usual patterns of keherwa, with eight beats, and dadra, with six
const KEHERWA = bols('Dha Ge Na Ti Na Ka Dhin Na')
const DADRA = bols('Dha Dhin Na Dha Tin Na')
const none = { kick: [], snare: [], hat: [], bass: [], fifth: [] }
const GROOVES = {
  easy: { ...none, tabla: KEHERWA, bass: [0], fifth: [4] },
  jam: { kick: [0, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [0, 3], fifth: [4] },
  waltz: { ...none, tabla: bols('Dha - Dhin - Na -'), bass: [0] },
  flow: { ...none, tabla: DADRA, bass: [0], fifth: [3] },
  island: { ...none, tabla: KEHERWA, hat: [2, 6], bass: [0, 3], fifth: [6] },
  swing: { kick: [0, 4], snare: [2, 6], hat: [0, 2, 3, 4, 6, 7], bass: [0, 4], fifth: [2, 6] },
  rock: { kick: [0, 4, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [0, 1, 2, 3, 4, 5, 6, 7], fifth: [], loud: 1.3 },
  triplets: { kick: [0, 6], snare: [3, 9], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], bass: [0], fifth: [6] },
  strings: { ...none, tabla: bols('Dha - - Ti Na - Ti -'), bass: [0] },
  /** For tunes, with four beats to the bar and with three */
  keherwa: { ...none, tabla: KEHERWA, drone: true },
  rupakam: { ...none, tabla: bols('Dha - Dhin Na Tin Na'), drone: true },
  /** For film songs: tabla, a shaker and a moving bass */
  filmi: { ...none, tabla: KEHERWA, hat: [1, 3, 5, 7], bass: [0, 3], fifth: [6] },
  /** Under a melody with chords of its own: low note, then chord */
  song: { ...none, bass: [0, 4], comp: [2, 6], hat: [2, 6] },
  songWaltz: { ...none, bass: [0], comp: [2, 4], hat: [2, 4] },
} satisfies Record<string, Groove>
export type Backing = keyof typeof GROOVES

const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
let noise: AudioBuffer | null = null

function noiseOf(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/** `play` one slot of a bar at a time. `stop` hushes what is still sounding. */
export function startBand(style: Backing, key = 0) {
  const ctx = audioContext()
  const out = ctx.createGain()
  const groove: Groove = GROOVES[style]
  out.gain.value = 0.36 * (groove.loud ?? 1)
  // Rounds off the drums and the bass, so that they stay behind the ukulele
  const warm = ctx.createBiquadFilter()
  warm.type = 'lowpass'
  warm.frequency.value = 3800
  warm.Q.value = 0.5
  out.connect(warm).connect(mixer())
  /** The note the tabla is tuned to: the first chord's root, or C for tunes */
  let sa = 0

  function fade(at: number, volume: number, length: number, attack = 0.007) {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(volume, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    gain.connect(out)
    return gain
  }
  function tone(type: OscillatorType, midi: number, at: number, volume: number, length: number, attack?: number) {
    const oscillator = ctx.createOscillator()
    oscillator.type = type
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    oscillator.connect(fade(at, volume, length, attack))
    oscillator.start(at)
    oscillator.stop(at + length)
    return oscillator
  }
  function hiss(kind: BiquadFilterType, hertz: number, at: number, volume: number, length: number) {
    const source = ctx.createBufferSource()
    source.buffer = noiseOf(ctx)
    const filter = ctx.createBiquadFilter()
    filter.type = kind
    filter.frequency.value = hertz
    source.connect(filter).connect(fade(at, volume, length))
    source.start(at)
    source.stop(at + length)
  }

  /** The right-hand drum rings on a clear note; the left-hand one swoops up from below. */
  function tabla(bol: Bol, at: number) {
    if (bol === 'Dha' || bol === 'Na') {
      ;[[0, 0.26, 0.3], [12.2, 0.09, 0.16], [19.3, 0.035, 0.1]].forEach(([up, volume, length]) => tone('sine', sa + up, at, volume * 0.85, length * 1.25))
      hiss('bandpass', 2000, at, 0.045, 0.03)
    }
    if (bol === 'Dhin' || bol === 'Tin') {
      ;[[0, 0.26, 0.5], [12.2, 0.04, 0.24]].forEach(([up, volume, length]) => tone('sine', sa - 1 + up, at, volume * 0.85, length * 1.2, 0.008))
    }
    if (bol === 'Ti') hiss('bandpass', 1200, at, 0.1, 0.05)
    if (bol === 'Ka') hiss('bandpass', 440, at, 0.2, 0.07)
    if (bol === 'Dha' || bol === 'Dhin' || bol === 'Ge') {
      const low = tone('sine', 38, at, bol === 'Ge' ? 0.4 : 0.48, 0.5, 0.012)
      low.frequency.setValueAtTime(74, at)
      low.frequency.exponentialRampToValueAtTime(bol === 'Ge' ? 108 : 92, at + 0.2)
    }
  }

  return {
    play(slot: number, chord: Chord | null, at: number, barSeconds: number) {
      at += Math.random() * 0.008 // people never land on the very same instant
      sa ||= 72 + (chord ? Math.max(0, ROOTS.indexOf(chord.root)) - (ROOTS.indexOf(chord.root) > 6 ? 12 : 0) : key - (key > 6 ? 12 : 0))
      if (groove.tabla) tabla(groove.tabla[slot], at)
      if (groove.drone && slot % 2 === 0) {
        // Pa, Sa, Sa, and the low Sa, over and over
        const midi = [55, 60, 60, 48][(slot / 2) % 4] + key - (key > 6 ? 12 : 0)
        tone('triangle', midi, at, 0.09, 1.6, 0.05)
        tone('sawtooth', midi, at, 0.012, 1.1, 0.12)
      }
      if (groove.kick.includes(slot)) tone('sine', 45, at, 0.8, 0.16).frequency.exponentialRampToValueAtTime(45, at + 0.12)
      if (groove.snare.includes(slot)) hiss('bandpass', 1900, at, 0.35, 0.13)
      if (groove.hat.includes(slot)) hiss('highpass', 6500, at, slot % 2 ? 0.045 : 0.075, 0.07)
      if (!chord) return
      const root = 36 + Math.max(0, ROOTS.indexOf(chord.root)) // open strings are heard over C
      const low = root < 40 ? root + 12 : root
      if (groove.bass.includes(slot)) tone('triangle', low, at, 0.42, Math.min(1.3, barSeconds / 2), 0.012)
      if (groove.fifth.includes(slot)) tone('triangle', low + 7 > 52 ? low - 5 : low + 7, at, 0.34, Math.min(1.3, barSeconds / 2), 0.012)
      if (groove.comp) {
        if (groove.comp.includes(slot)) chord.frets.forEach((fret, s) => tone('triangle', OPEN_MIDI[s] + fret - 12, at + s * 0.012, 0.1, 0.7, 0.01))
      } else if (slot === 0) chord.frets.forEach((fret, s) => tone('sine', OPEN_MIDI[s] + fret - 12, at, 0.06, barSeconds * 1.25, barSeconds / 4))
    },
    stop() {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
      setTimeout(() => out.disconnect(), 400)
    },
  }
}
