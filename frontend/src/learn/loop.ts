import { startBand, type Backing } from '../band'
import { audioContext, pluck, strum, tick } from '../sound'
import { METERS, slotSeconds, type Meter } from './meter'
import type { Step } from './steps'

const LOOKAHEAD = 0.12

export interface Playing {
  steps: Step[]
  bpm: number
  meter?: Meter
  swing?: boolean
  /** A band to play along with */
  backing?: Backing
  /** A tick on every beat */
  click: boolean
  /** Play the strums and notes themselves */
  sound: boolean
}

/**
 * Plays half-beats in time on the audio clock, round and round, or until `end`. Below 0 it only counts in.
 * `settings` is read on every step, so the tempo can change while it plays. Returns a function that stops it.
 */
export function playSteps(
  settings: () => Playing, from: number, onStep: (step: number) => void, end?: { after: number; done: () => void },
): () => void {
  const ctx = audioContext()
  let step = from
  let at = ctx.currentTime + 0.15
  const due: { step: number; at: number }[] = []
  let frame = 0
  let band: ReturnType<typeof startBand> | undefined
  let style: Backing | undefined
  const stop = () => {
    cancelAnimationFrame(frame)
    band?.stop()
  }
  const run = () => {
    frame = requestAnimationFrame(run)
    const now = ctx.currentTime
    const { steps, bpm, meter = '4/4', swing, backing, click, sound } = settings()
    const { slots, beats, strong } = METERS[meter]
    if (backing !== style) {
      band?.stop()
      band = backing && startBand(backing)
      style = backing
    }
    // After a pause in drawing, such as a hidden tab, carry on from here rather than catch up
    if (at < now - 0.5) at = now + 0.05
    while (at < now + LOOKAHEAD && !(end && step >= end.after)) {
      const slot = ((step % slots) + slots) % slots
      if (beats.includes(slot) && (step < 0 || click)) tick(at, strong.includes(slot))
      if (step >= 0) {
        const { chord, stroke, notes } = steps[step % steps.length]
        band?.play(slot, chord, at, (slots * 30) / bpm)
        if (sound) {
          if (stroke && chord) strum(chord.frets, at, stroke)
          notes.forEach((n) => pluck(n.string, n.fret, at, 0.6))
        }
      }
      due.push({ step, at })
      step++
      at += slotSeconds(slot, bpm, swing)
    }
    let shown: number | undefined
    while (due.length && due[0].at <= now) shown = due.shift()!.step
    if (shown !== undefined) onStep(shown)
    if (end && step >= end.after && !due.length && now >= at) {
      stop()
      end.done()
    }
  }
  frame = requestAnimationFrame(run)
  return stop
}
