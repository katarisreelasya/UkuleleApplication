/** A small backing band, made as it plays: drums, a bass on the root of the chord, and a soft pad under it */
import { audioContext, OPEN_MIDI } from './sound'
import type { Chord } from './types'

/** Slots of the bar at which each plays. The bass plays the root, or the fifth above it where `fifth` has the slot. */
interface Groove { kick: number[]; snare: number[]; hat: number[]; bass: number[]; fifth: number[]; loud?: number }
const GROOVES = {
  easy: { kick: [0, 4], snare: [], hat: [0, 2, 4, 6], bass: [0], fifth: [4] },
  jam: { kick: [0, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [0, 3], fifth: [4] },
  waltz: { kick: [0], snare: [2, 4], hat: [], bass: [0], fifth: [] },
  flow: { kick: [0], snare: [3], hat: [0, 1, 2, 3, 4, 5], bass: [0], fifth: [3] },
  island: { kick: [0, 3, 4], snare: [2, 6], hat: [1, 3, 5, 7], bass: [0, 3], fifth: [6] },
  swing: { kick: [0, 4], snare: [2, 6], hat: [0, 2, 3, 4, 6, 7], bass: [0, 4], fifth: [2, 6] },
  rock: { kick: [0, 4, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [0, 1, 2, 3, 4, 5, 6, 7], fifth: [], loud: 1.3 },
  triplets: { kick: [0, 6], snare: [3, 9], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], bass: [0], fifth: [6] },
  strings: { kick: [0], snare: [], hat: [4], bass: [0], fifth: [] },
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
export function startBand(style: Backing) {
  const ctx = audioContext()
  const out = ctx.createGain()
  const groove: Groove = GROOVES[style]
  out.gain.value = 0.55 * (groove.loud ?? 1)
  out.connect(ctx.destination)

  function fade(at: number, volume: number, length: number, attack = 0.002) {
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

  return {
    play(slot: number, chord: Chord | null, at: number, barSeconds: number) {
      if (groove.kick.includes(slot)) tone('sine', 45, at, 0.8, 0.16).frequency.exponentialRampToValueAtTime(45, at + 0.12)
      if (groove.snare.includes(slot)) hiss('bandpass', 1900, at, 0.35, 0.13)
      if (groove.hat.includes(slot)) hiss('highpass', 7500, at, slot % 2 ? 0.08 : 0.13, 0.05)
      if (!chord) return
      const root = 36 + Math.max(0, ROOTS.indexOf(chord.root)) // open strings are heard over C
      const low = root < 40 ? root + 12 : root
      if (groove.bass.includes(slot)) tone('triangle', low, at, 0.5, Math.min(0.9, barSeconds / 3))
      if (groove.fifth.includes(slot)) tone('triangle', low + 7 > 52 ? low - 5 : low + 7, at, 0.42, Math.min(0.9, barSeconds / 3))
      if (slot === 0) chord.frets.forEach((fret, s) => tone('sine', OPEN_MIDI[s] + fret - 12, at, 0.05, barSeconds, barSeconds / 5))
    },
    stop() {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
      setTimeout(() => out.disconnect(), 400)
    },
  }
}
