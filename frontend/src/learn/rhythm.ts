/**
 * Judges playing in time from the microphone: strums with their accents and mutes, picked strings in order, and
 * free playing over a scale. It hears when a stroke came, how loud it was, how long it rang and, for single
 * strings, which note it was. It cannot hear whether the hand went down or up.
 */
import { OPEN_MIDI } from '../sound'
import { findPlucks, HEAD, hearPluck, isStrum, judgeString, judgeStrum, loudness, TAIL, type Result } from './hear'

const STRINGS = ['G', 'C', 'E', 'A']
const PICKERS = ['thumb', 'index finger', 'middle finger', 'ring finger']

/** How hard a stroke is meant to be: soft, normal or strong */
export type Force = 0 | 1 | 2
/** Something to play, in seconds from beat 1 */
export interface Due {
  at: number
  force?: Force
  muted?: boolean
  /** For a single string */
  note?: { string: number; fret: number }
  /** What to call it: Downstroke, Mute, or the string */
  name: string
}

/** What the microphone took in. `lead` is how many seconds of it come before beat 1. */
export interface Take { sound: Float32Array; rate: number; floor: number; lead: number }

/** Everything that was struck, in seconds from beat 1 */
export function hitsOf({ sound, rate, floor, lead }: Take): number[] {
  return findPlucks(sound, rate, floor).map((i) => i / rate - lead)
}

export interface Fit {
  /** For each thing due, the hit that belongs to it, or -1 */
  hits: number[]
  /** How far each came from its time, in seconds. Positive is late. */
  late: number[]
  /** Hits that belong to nothing */
  extra: number
  /** The player's own beat next to the given one: below 1 is quicker */
  pace: number
  tolerance: number
}

/** Pairs what was heard with what was due. The microphone is always a little late, and few people keep the
 *  exact tempo by themselves, so the delay and a slightly different pace are worked out first. */
export function fit(hits: number[], due: number[]): Fit {
  const gaps = due.slice(1).map((d, i) => d - due[i])
  const tolerance = Math.min(0.14, 0.42 * Math.min(1, ...gaps))
  const pairUp = (delay: number, pace: number) => {
    const pairs = due.map(() => -1)
    const late = due.map(() => 0)
    let [from, off] = [0, 0]
    due.forEach((d, i) => {
      const time = d * pace + delay
      while (from < hits.length && hits[from] < time - tolerance) from++
      let best = -1
      for (let h = from; h < hits.length && hits[h] <= time + tolerance; h++) {
        if (best < 0 || Math.abs(hits[h] - time) < Math.abs(hits[best] - time)) best = h
      }
      if (best < 0) return
      pairs[i] = best
      late[i] = hits[best] - time
      off += Math.abs(late[i])
      from = best + 1
    })
    const found = pairs.filter((p) => p >= 0).length
    return { pairs, late, found, value: found - off / tolerance / 3 - Math.abs(delay - 0.05) - Math.abs(pace - 1) * 5 }
  }
  let best = { ...pairUp(0, 1), pace: 1 }
  for (let pace = 0.92; pace <= 1.081; pace += 0.01) {
    for (let delay = -0.2; delay <= 0.35; delay += 0.01) {
      const tried = pairUp(delay, pace)
      if (tried.value > best.value) best = { ...tried, pace }
    }
  }
  const { pairs, late, found, pace } = best
  return { hits: pairs, late, extra: hits.length - found, pace, tolerance }
}

export interface Verdict {
  score: number
  /** One for each thing that was due */
  results: Result[]
  /** What to work on first */
  advice: string
}

const good: Result = { grade: 'good', note: 'Detected' }
const worth = { good: 1, soft: 0.6, bad: 0 }

function sumUp(results: Result[], { hits, extra, pace }: Fit, due: Due[]): Verdict {
  const found = hits.filter((h) => h >= 0).length
  const allowed = Math.ceil(due.length / 8)
  const total = results.reduce((sum, r) => sum + worth[r.grade], 0)
  const score = Math.round((100 * total) / (due.length + Math.max(0, extra - allowed) * 0.5 || 1))
  const wrong = results.filter((r) => r.grade === 'bad')
  // The most common complaint, and the first place it came up
  const counts = new Map<string, number>()
  wrong.forEach((r) => counts.set(r.note, (counts.get(r.note) ?? 0) + 1))
  const [note, times] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? []
  const first = results.findIndex((r) => r.note === note)
  const advice = found < due.length / 3 ? 'I could not match your playing to the pattern. Try a slower tempo, and move closer to the microphone.'
    : note ? `${due[first].name}: ${note}${times! > 1 ? ` This happened ${times} times.` : ''}`
    : extra > allowed ? `I heard ${extra} extra ${extra === 1 ? 'stroke' : 'strokes'}. Keep to the pattern, and let the strings ring in the gaps.`
    : pace < 0.965 ? 'You were quicker than the beat. Watch the pattern light up, and hold back a little.'
    : pace > 1.035 ? 'You were slower than the beat. Watch the pattern light up, or choose a slower tempo.'
    : results.find((r) => r.grade === 'soft')?.note ?? 'Steady and even. Well played!'
  return { score, results, advice }
}

function timing(late: number, tolerance: number): Result {
  if (Math.abs(late) < tolerance * 0.65) return good
  return { grade: 'soft', note: `A little ${late > 0 ? 'late' : 'early'}. Keep the strokes evenly spaced.` }
}

const decibels = (power: number) => 10 * Math.log10(Math.max(power, 1e-10))
const middle = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]

const LOUDER = 1.5 // decibels that one force has to be above the one below it
const MUTED = 13 // decibels lost in the first tenth of a second and a half
const MORE_MUTED = 7 // or this much more than the strums that ring

/** Strums: whether each came, and in time. Where the pattern asks for it, also how loud it was and whether it was cut short. */
export function judgeStrumming(take: Take, due: Due[]): Verdict {
  const { sound, rate, lead } = take
  const hits = hitsOf(take)
  const fitted = fit(hits, due.map((d) => d.at))
  const power = (from: number, to: number) => loudness(sound, Math.max(0, Math.round((from + lead) * rate)), Math.min(sound.length, Math.round((to + lead) * rate))) ** 2
  const heard = fitted.hits.map((h) => {
    if (h < 0) return null
    const strike = power(hits[h], hits[h] + 0.06)
    return { force: decibels(Math.max(strike / 10, strike - power(hits[h] - 0.05, hits[h] - 0.01))), faded: decibels(strike) - decibels(power(hits[h] + 0.13, hits[h] + 0.2)) }
  })
  const all = <T>(pick: (d: Due) => boolean, value: (h: NonNullable<(typeof heard)[number]>) => T) => due.flatMap((d, i) => (heard[i] && pick(d) ? [value(heard[i]!)] : []))
  const forces = [0, 1, 2].map((f) => middle(all((d) => (d.force ?? 1) === f && !d.muted, (h) => h.force)))
  const mixed = new Set(due.map((d) => d.force ?? 1)).size > 1
  const ringing = middle(all((d) => !d.muted, (h) => h.faded))
  const mutes = due.some((d) => d.muted)

  const results = due.map((d, i): Result => {
    const h = heard[i]
    if (!h) return { grade: 'bad', note: 'I did not hear this one. Practise slowly, and keep your hand moving.' }
    if (d.muted && h.faded < MUTED && !(ringing !== undefined && h.faded > ringing + MORE_MUTED)) {
      return { grade: 'bad', note: 'This should be muted, but it rang on. Touch all four strings as you strum.' }
    }
    if (mutes && !d.muted && h.faded > MUTED + 4) return { grade: 'soft', note: 'This one should ring, but it was cut short. Press the chord down again.' }
    if (mixed && !d.muted) {
      const force = d.force ?? 1
      const below = forces.slice(0, force).findLast((f) => f !== undefined)
      if (below !== undefined && h.force < below + LOUDER) return { grade: 'bad', note: 'This one should stand out more. Give it a little more swing, with a loose wrist.' }
      const above = forces.slice(force + 1).find((f) => f !== undefined)
      if (above !== undefined && h.force > above - LOUDER / 2) return { grade: 'soft', note: 'This one should be softer, so that the strong ones stand out.' }
    }
    return timing(fitted.late[i], fitted.tolerance)
  })
  return sumUp(results, fitted, due)
}

// `clear` of a pluck. In real recordings single strings stay above this, and strums below it.
const SINGLE = 0.82

/** Picked strings: whether each came in time, and on the right string */
export function judgePicking(take: Take, due: Due[]): Verdict {
  const { sound, rate, lead } = take
  const hits = hitsOf(take)
  const fitted = fit(hits, due.map((d) => d.at))
  const chord = due.map((d) => d.note!)
  const results = due.map((d, i): Result => {
    const { string, fret } = d.note!
    if (fitted.hits[i] < 0) return { grade: 'bad', note: 'I did not hear this one. Go slowly, and pluck one string on each beat.' }
    const { part, onset } = around(sound, rate, hits[fitted.hits[i]] + lead)
    const heard = hearPluck(part, rate, onset)
    if ((heard?.clear ?? 0) < SINGLE && isStrum(part, rate, onset)) return { grade: 'bad', note: 'More than one string sounded here. Pluck only the one that is marked.' }
    const wanted = OPEN_MIDI[string] + fret
    // Among other ringing strings an overtone can be all that stands out of a string plucked again
    const overtone = heard && [19, 24].includes(heard.midi - wanted)
    const result = judgeString(string, fret, overtone ? { ...heard, midi: wanted } : heard)
    if (result.grade !== 'bad') return result.grade === 'soft' ? result : timing(fitted.late[i], fitted.tolerance)
    // Perhaps it was one of the other strings of the pattern
    const nearby = chord.slice(Math.max(0, i - 4), i + 5).find((n) => n.string !== string && OPEN_MIDI[n.string] + n.fret === heard?.midi)
    return nearby ? { grade: 'bad', note: `I heard the ${STRINGS[nearby.string]} string. It should be ${STRINGS[string]}, played with your ${PICKERS[string]}.` } : result
  })
  return sumUp(results, fitted, due)
}

/** The sound around one hit, `at` seconds into the take, cut the way hear.ts wants it */
function around(sound: Float32Array, rate: number, at: number) {
  const start = Math.max(0, Math.round((at - HEAD) * rate))
  return { part: sound.slice(start, Math.round((at + TAIL) * rate)), onset: Math.round(at * rate) - start }
}

export interface Played { midi: number; inside: boolean }
export interface JamVerdict {
  score: number
  /** The notes in the order they were played */
  played: Played[]
  parts: { name: string; score: number; note: string }[]
}

const LONGEST_REST = 3.5 // seconds without a note before the melody counts as broken off

/** Free playing. No melody is wrong: it only looks at whether the notes belong to the scale, sit on the beat, sound clear and keep going. */
export function judgeJam(take: Take, scale: number[], beat: number, seconds: number, swing = false): JamVerdict {
  const { sound, rate, lead } = take
  const hits = hitsOf(take).filter((h) => h > -0.2 && h < seconds + 0.3)
  let clear = 0
  const played = hits.flatMap((h): Played[] => {
    const { part, onset } = around(sound, rate, h + lead)
    const heard = hearPluck(part, rate, onset)
    if (!heard || heard.clear < 0.2) return []
    if (heard.clear >= 0.45 && heard.faded < 24) clear++
    return [{ midi: heard.midi, inside: scale.includes(((heard.midi % 12) + 12) % 12) }]
  })
  if (played.length < 4) {
    return { score: 0, played, parts: [{ name: 'Notes', score: 0, note: 'I heard too few notes to say anything. Play single strings, and move closer to the microphone.' }] }
  }
  const inside = played.filter((p) => p.inside).length / played.length
  // Notes may fall on the beat or halfway, or on its thirds when it swings. The best delay for the whole take is found first.
  const grid = beat / (swing ? 3 : 2)
  let steady = 0
  for (let delay = 0; delay < grid; delay += grid / 24) {
    const near = hits.filter((h) => { const off = (((h - delay) % grid) + grid) % grid; return Math.min(off, grid - off) < Math.min(0.09, grid * 0.27) }).length
    steady = Math.max(steady, near / hits.length)
  }
  const edges = [0, ...hits, seconds]
  const rest = Math.max(...edges.slice(1).map((e, i) => e - edges[i]))
  const share = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100)
  const parts = [
    { name: 'Notes from the scale', score: share(inside), note: inside === 1 ? 'Every note belongs.' : inside > 0.9 ? 'Nearly every note belongs.' : 'Some notes were outside the scale. That can be a nice surprise, but check the picture of the neck.' },
    // Notes at random would fall near the grid about half of the time
    { name: 'In time', score: share((steady - 0.4) / 0.45), note: steady > 0.8 ? 'You stayed with the beat.' : 'Try tapping your foot, and place your notes on the beat or halfway to the next.' },
    { name: 'Clear notes', score: share(clear / played.length / 0.9), note: clear > played.length * 0.8 ? 'Your notes ring.' : 'Press close behind the fret, and let each note ring a little.' },
    { name: 'Kept going', score: share(rest <= LONGEST_REST ? 1 : LONGEST_REST / rest), note: rest <= LONGEST_REST ? 'The melody never broke off.' : 'There was a long gap. Repeating your last few notes is always allowed.' },
  ]
  const score = Math.round(parts[0].score * 0.5 + parts[1].score * 0.15 + parts[2].score * 0.15 + parts[3].score * 0.2)
  return { score, played, parts }
}

export interface BarVerdict {
  /** A strum came on beat 1 */
  onTime: boolean
  /** At least one strum of the bar was the right chord */
  right: boolean
}

/** One bar for each chord, strummed on every beat */
export function judgeChanges(take: Take, shapes: number[][], beat: number): BarVerdict[] {
  const { sound, rate, lead } = take
  const hits = hitsOf(take)
  const due = shapes.flatMap((_, bar) => [0, 1, 2, 3].map((b) => (bar * 4 + b) * beat))
  const { hits: pairs } = fit(hits, due)
  return shapes.map((frets, bar) => {
    const mine = pairs.slice(bar * 4, bar * 4 + 4)
    return {
      onTime: mine[0] >= 0,
      right: mine.some((h) => {
        if (h < 0) return false
        const from = Math.round((hits[h] + lead) * rate)
        return judgeStrum(sound.slice(from, from + Math.round(0.45 * rate)), rate, 0, frets).grade === 'good'
      }),
    }
  })
}
