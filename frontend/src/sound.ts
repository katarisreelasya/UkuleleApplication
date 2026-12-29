/** The app's own sounds: a plucked-string ukulele and a metronome tick.
 *  `at` is a time on the audio clock, audioContext().currentTime. Leave it out to play now. */

export const OPEN_MIDI = [67, 60, 64, 69] // G C E A

let context: AudioContext | null = null
let limiter: AudioNode | null = null
const bodies = new Map<string, AudioNode>()
const strings = new Map<string, { buffer: AudioBuffer; hertz: number }>()

interface Voice {
  /** The body of the instrument: how much brightness it lets through, in Hz */
  body: number
  /** How soft the finger is, 0 to 1 */
  soft: number
  /** What a string keeps each time round, as half of the whole. Nearer 0.5 rings longer. */
  keep: number
}

/** Sounds from the shop. The music box is built differently, in chimeSound. */
const VOICES: Record<string, Voice> = {
  classic: { body: 4200, soft: 0.5, keep: 0.4975 },
  mellow: { body: 1700, soft: 0.8, keep: 0.4965 },
  bright: { body: 11000, soft: 0, keep: 0.499 },
  'music-box': { body: 9000, soft: 0, keep: 0 },
}
let current = 'classic'
export const setVoice = (voice: string) => { current = voice in VOICES ? voice : 'classic' }

/** Call from a click handler: browsers keep audio locked until the first one. */
export function audioContext(): AudioContext {
  if (!context) {
    context = new AudioContext()
    limiter = context.createDynamicsCompressor() // stops chords clipping
    limiter.connect(context.destination)
  }
  if (context.state === 'suspended') void context.resume()
  return context
}

/** Takes the edge off the strings, as the wood of a real one does */
function bodyOf(ctx: AudioContext, voice: string) {
  let body = bodies.get(voice)
  if (!body) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = VOICES[voice].body
    filter.connect(limiter!)
    bodies.set(voice, (body = filter))
  }
  return body
}

function soundOf(ctx: AudioContext, midi: number, voice: string) {
  const key = `${voice} ${midi}`
  let sound = strings.get(key)
  if (!sound) strings.set(key, (sound = voice === 'music-box' ? chimeSound(ctx, midi) : stringSound(ctx, midi, VOICES[voice])))
  return sound
}

/** A small metal tongue: pure tones, the high ones gone almost at once. Quieter at its peak, as it fades more slowly than a string. */
function chimeSound(ctx: AudioContext, midi: number) {
  const hertz = 440 * 2 ** ((midi - 69) / 12)
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (const [ratio, volume, fade] of [[1, 0.3, 0.45], [2, 0.08, 0.25], [6.27, 0.05, 0.06]]) {
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      data[i] += volume * Math.exp(-t / fade) * Math.sin(2 * Math.PI * hertz * ratio * t)
    }
  }
  return { buffer, hertz }
}

/** Karplus-Strong: a noise burst going round a delay line, losing its brightness each lap. */
function stringSound(ctx: AudioContext, midi: number, { soft, keep }: Voice) {
  const period = Math.round(ctx.sampleRate / (440 * 2 ** ((midi - 69) / 12)))
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let previous = 0
  for (let i = 0; i < period; i++) {
    previous = soft * previous + (1 - soft) * (Math.random() * 2 - 1)
    data[i] = previous
  }
  for (let i = period + 1; i < data.length; i++) {
    data[i] = keep * (data[i - period] + data[i - period - 1])
  }
  const peak = data.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  for (let i = 0; i < data.length; i++) data[i] *= (0.8 / peak) * Math.min(1, (data.length - i) / 2000)
  return { buffer, hertz: ctx.sampleRate / (period + 0.5) }
}

export function pluck(string: number, fret: number, at = 0, volume = 0.5, voice = current, slide?: number | null, rings?: number) {
  const ctx = audioContext()
  const midi = OPEN_MIDI[string] + fret
  const { buffer, hertz } = soundOf(ctx, midi, voice)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = (440 * 2 ** ((midi - 69) / 12)) / hertz // exact tuning
  const gain = ctx.createGain()
  gain.gain.value = volume
  source.connect(gain).connect(bodyOf(ctx, voice))
  const start = Math.max(ctx.currentTime, at)
  if (slide != null) { // the finger moves along the ringing string
    const rate = source.playbackRate.value
    source.playbackRate.setValueAtTime(rate, start + 0.2)
    source.playbackRate.exponentialRampToValueAtTime(rate * 2 ** ((slide - fret) / 12), start + 0.4)
  }
  source.start(start)
  if (rings) gain.gain.setTargetAtTime(0, start, rings)
}

/** A strum with a hand lying on the strings: a short, dry sound */
export function chuck(frets: number[], at = 0, volume = 0.45) {
  const start = Math.max(audioContext().currentTime, at)
  frets.forEach((fret, string) => pluck(string, fret, start + string * 0.008, volume, current, null, 0.018))
}

export function strum(frets: number[], at = 0, direction: 'D' | 'U' = 'D', volume = 0.35, voice = current) {
  const start = Math.max(audioContext().currentTime, at)
  const order = direction === 'D' ? [0, 1, 2, 3] : [3, 2, 1, 0]
  order.forEach((string, i) =>
    pluck(string, frets[string], start + i * 0.014, direction === 'D' ? volume : volume * 0.7, voice),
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
