/** The app's own sounds: a plucked-string ukulele and a metronome tick.
 *  `at` is a time on the audio clock, audioContext().currentTime. Leave it out to play now. */

export const OPEN_MIDI = [67, 60, 64, 69] // G C E A

let context: AudioContext | null = null
let output: AudioNode | null = null
const strings = new Map<number, { buffer: AudioBuffer; hertz: number }>()

/** Call from a click handler: browsers keep audio locked until the first one. */
export function audioContext(): AudioContext {
  if (!context) {
    context = new AudioContext()
    // A gentle body: takes the edge off the string, and stops chords clipping
    const body = context.createBiquadFilter()
    body.type = 'lowpass'
    body.frequency.value = 4200
    const limiter = context.createDynamicsCompressor()
    body.connect(limiter).connect(context.destination)
    output = body
  }
  if (context.state === 'suspended') void context.resume()
  return context
}

/** Karplus-Strong: a noise burst going round a delay line, losing its brightness each lap. */
function stringSound(ctx: AudioContext, midi: number) {
  const known = strings.get(midi)
  if (known) return known
  const period = Math.round(ctx.sampleRate / (440 * 2 ** ((midi - 69) / 12)))
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let previous = 0
  for (let i = 0; i < period; i++) {
    previous = 0.5 * previous + 0.5 * (Math.random() * 2 - 1)
    data[i] = previous
  }
  for (let i = period + 1; i < data.length; i++) {
    data[i] = 0.4975 * (data[i - period] + data[i - period - 1])
  }
  const peak = data.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  for (let i = 0; i < data.length; i++) data[i] *= (0.8 / peak) * Math.min(1, (data.length - i) / 2000)
  const sound = { buffer, hertz: ctx.sampleRate / (period + 0.5) }
  strings.set(midi, sound)
  return sound
}

export function pluck(string: number, fret: number, at = 0, volume = 0.5) {
  const ctx = audioContext()
  const midi = OPEN_MIDI[string] + fret
  const { buffer, hertz } = stringSound(ctx, midi)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = (440 * 2 ** ((midi - 69) / 12)) / hertz // exact tuning
  const gain = ctx.createGain()
  gain.gain.value = volume
  source.connect(gain).connect(output!)
  source.start(Math.max(ctx.currentTime, at))
}

export function strum(frets: number[], at = 0, direction: 'D' | 'U' = 'D', volume = 0.35) {
  const start = Math.max(audioContext().currentTime, at)
  const order = direction === 'D' ? [0, 1, 2, 3] : [3, 2, 1, 0]
  order.forEach((string, i) =>
    pluck(string, frets[string], start + i * 0.014, direction === 'D' ? volume : volume * 0.7),
  )
}

export function tick(time: number, accent = false) {
  const ctx = audioContext()
  const at = Math.max(ctx.currentTime, time)
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.frequency.value = accent ? 1600 : 1100
  gain.gain.setValueAtTime(0.3, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(at)
  oscillator.stop(at + 0.06)
}
