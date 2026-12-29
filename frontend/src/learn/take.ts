import { audioContext } from '../sound'
import { micProblem } from '../tuner/useTuner'
import { playSteps, type Playing } from './loop'
import { barSeconds, METERS, slotSeconds } from './meter'
import { listenToRoom, openMicrophone, type Microphone } from './microphone'
import type { Take } from './rhythm'

const LEAD = 0.3 // seconds kept from before beat 1, for those who start early
const TAIL = 0.6 // and after the end

export type TakePhase = 'opening' | 'room' | 'playing'

interface Asked {
  playing: Playing
  /** Steps to play before it is over */
  steps: number
  onPhase: (phase: TakePhase) => void
  /** Below 0 is the count-in */
  onStep: (step: number) => void
  onDone: (take: Take) => void
  onProblem: (words: string) => void
}

/** Counts in, then records while the pattern goes by in silence. Returns a function that calls it off.
 *  Clicks and the band would be heard by the microphone too, so `playing` should only ask for them with headphones. */
export function recordTake({ playing, steps, onPhase, onStep, onDone, onProblem }: Asked): () => void {
  let mic: Microphone | undefined
  let stopSteps: (() => void) | undefined
  let over = false
  const stop = () => {
    over = true
    stopSteps?.()
    mic?.close()
  }
  const run = async () => {
    const { bpm, meter = '4/4' } = playing
    const { slots } = METERS[meter]
    const ctx = audioContext()
    onPhase('opening')
    try {
      mic = await openMicrophone(barSeconds(bpm, meter) * (steps / slots + 1) + 6)
    } catch (e) {
      if (!over) onProblem(micProblem(e))
      return
    }
    if (over) return mic.close()
    onPhase('room')
    const floor = await listenToRoom(mic, () => over)
    if (over || floor === null) return
    if (typeof floor === 'string') {
      stop()
      return onProblem(floor)
    }
    const { rate, now, between } = mic
    let start = 0
    onPhase('playing')
    stopSteps = playSteps(() => playing, -slots, (step, at) => {
      // Worked out from when it was due, as the screen may be a little behind
      if (step >= 0 && !start) start = Math.round(now() - (ctx.currentTime - at + step * slotSeconds(0, bpm, false, meter)) * rate)
      onStep(step)
    }, {
      after: steps,
      done: () => setTimeout(() => {
        if (over) return
        const lead = Math.round(LEAD * rate)
        const sound = between(start - lead, now())
        stop()
        onDone({ sound, rate, floor, lead: LEAD })
      }, TAIL * 1000),
    })
  }
  void run()
  return stop
}
