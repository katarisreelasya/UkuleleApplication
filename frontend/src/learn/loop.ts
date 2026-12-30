import { startBand, type Backing } from '../band'
import { audioContext, chuck, pluck, strum, tick } from '../sound'
import { barSeconds, METERS, slotSeconds, type Meter } from './meter'
import type { Step } from './steps'

const LOOKAHEAD = 0.12
const FORCE = { strong: 0.6, soft: 0.17 } // volume
/** The pulse of a bar: its strong beats lead, and what falls between the beats is lighter */
const PULSE = { strong: 0.37, beat: 0.32, between: 0.26 }

export interface Playing {
  steps: Step[]
  bpm: number
  meter?: Meter
  swing?: boolean
  /** A band to play along with */
  backing?: Backing
  /** Semitones from C up to the note its drone is on */
  sa?: number
  /** A tick on every beat */
  click: boolean
  /** Play the strums and notes themselves */
  sound: boolean
}

/**
 * Plays half-beats in time on the audio clock, round and round, or until `end`. Below 0 it only counts in.
 * `settings` is read on every step, so the tempo can change while it plays. `onStep` also gets the time it was due on the audio clock.
 * Returns a function that stops it.
 */
export function playSteps(
  settings: () => Playing, from: number, onStep: (step: number, at: number) => void, end?: { after: number; done: () => void },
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
    const { steps, bpm, meter = '4/4', swing, backing, sa, click, sound } = settings()
    const { slots, beats, strong } = METERS[meter]
    if (backing !== style) {
      band?.stop()
      band = backing && startBand(backing, sa)
      style = backing
    }
    // After a pause in drawing, such as a hidden tab, carry on from here rather than catch up
    if (at < now - 0.5) at = now + 0.05
    while (at < now + LOOKAHEAD && !(end && step >= end.after)) {
      const slot = ((step % slots) + slots) % slots
      if (beats.includes(slot) && (step < 0 || click)) tick(at, strong.includes(slot))
      if (step >= 0) {
        const { chord, stroke, force, muted, notes, under } = steps[step % steps.length]
        band?.play(slot, chord ?? under ?? null, at, barSeconds(bpm, meter))
        if (sound) {
          const pulse = PULSE[strong.includes(slot) ? 'strong' : beats.includes(slot) ? 'beat' : 'between']
          if (stroke && chord) (muted ? chuck(chord.frets, at) : strum(chord.frets, at, stroke, force ? FORCE[force] : pulse))
          notes.forEach((n) => pluck(n.string, n.fret, at, 0.3 + pulse * 0.8))
        }
      }
      due.push({ step, at })
      step++
      at += slotSeconds(slot, bpm, swing, meter)
    }
    let shown: { step: number; at: number } | undefined
    while (due.length && due[0].at <= now) shown = due.shift()
    if (shown) onStep(shown.step, shown.at)
    if (end && step >= end.after && !due.length && now >= at) {
      stop()
      end.done()
    }
  }
  frame = requestAnimationFrame(run)
  return stop
}
