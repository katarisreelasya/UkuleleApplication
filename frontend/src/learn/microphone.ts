import { audioContext } from '../sound'
import { loudness } from './hear'

const PATIENCE = 8 // seconds to let ringing strings die away
const NOISY = 0.03 // loudness of a room too noisy to judge in

const COLLECTOR = `registerProcessor('collector', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(1024); this.filled = 0 }
  process([input]) {
    if (!input[0]) return true
    this.block.set(input[0], this.filled)
    this.filled += input[0].length
    if (this.filled === this.block.length) { this.port.postMessage(this.block.slice()); this.filled = 0 }
    return true
  }
})`
const ready = new WeakSet<BaseAudioContext>()

export interface Microphone {
  rate: number
  /** Samples heard since it was opened */
  now: () => number
  /** Sound between two moments, counted in samples. Never recorded or sent anywhere. */
  between: (from: number, to: number) => Float32Array
  close: () => void
}

/** Keeps the last `keep` seconds. Rejects as getUserMedia does. micProblem in useTuner puts that into words. */
export async function openMicrophone(keep = 12): Promise<Microphone> {
  const ctx = audioContext()
  // The usual call-quality clean-up mangles a ringing string
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  await ctx.resume()
  if (!ready.has(ctx)) {
    const url = URL.createObjectURL(new Blob([COLLECTOR], { type: 'text/javascript' }))
    await ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    ready.add(ctx)
  }
  const size = Math.ceil(keep * ctx.sampleRate)
  const ring = new Float32Array(size)
  let count = 0
  const source = ctx.createMediaStreamSource(stream)
  const collector = new AudioWorkletNode(ctx, 'collector', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' })
  collector.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    for (const sample of data) ring[count++ % size] = sample
  }
  source.connect(collector)
  return {
    rate: ctx.sampleRate,
    now: () => count,
    between(from, to) {
      const start = Math.max(0, from)
      const sound = new Float32Array(Math.max(0, to - start))
      const head = ring.subarray(start % size, (start % size) + sound.length)
      sound.set(head)
      if (head.length < sound.length) sound.set(ring.subarray(0, sound.length - head.length), head.length)
      return sound
    },
    close: () => {
      source.disconnect()
      collector.port.onmessage = null
      stream.getTracks().forEach((track) => track.stop())
    },
  }
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Waits for quiet. Gives the loudness of the room, a problem in words, or null once `over` says to stop. */
export async function listenToRoom({ rate, now, between }: Microphone, over: () => boolean): Promise<number | string | null> {
  const opened = now()
  const from = performance.now()
  while (now() < opened + 0.8 * rate) {
    await pause(40)
    if (over()) return null
    if (performance.now() - from > 5000) return 'No sound is arriving from the microphone. Check that it is switched on and chosen in the browser.'
  }
  // The quietest tenth of a second, so that a cough does not count as the room
  const quietest = () => Math.min(...[1, 2, 3, 4, 5, 6].map((i) => loudness(between(Math.round(now() - (rate * i) / 10), Math.round(now() - (rate * (i - 1)) / 10)))))
  let floor = quietest()
  for (const until = now() + PATIENCE * rate; floor > NOISY && now() < until; floor = quietest()) {
    await pause(40)
    if (over()) return null
  }
  return floor > NOISY ? 'There is too much noise to hear you clearly. Try again somewhere quieter, with music and fans off.' : floor
}
