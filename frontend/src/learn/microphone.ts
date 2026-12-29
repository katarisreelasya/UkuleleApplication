import { audioContext } from '../sound'

const KEEP = 12 // seconds of sound to hold on to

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

/** Rejects as getUserMedia does. micProblem in useTuner puts that into words. */
export async function openMicrophone(): Promise<Microphone> {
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
  const size = KEEP * ctx.sampleRate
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
