import type { Exercise } from '../learn/classes'
import type { Stroke } from '../types'
import { INDIAN_SONGS } from './indianSongs'

export type Skill = 'changes' | 'strumming' | 'picking' | 'tune'

export interface Drill {
  id: string
  skill: Skill
  title: string
  /** What to know about it, where the advice for its skill does not say enough */
  about?: string
  exercise: Exercise
}

export const SKILLS: Record<Skill, { name: string; about: string }> = {
  changes: { name: 'Chord changes', about: 'Start moving on the last beat, so the new chord lands on time. Keep going if one buzzes.' },
  strumming: { name: 'Strumming', about: 'Keep your hand swinging down and up, even when it misses the strings on purpose.' },
  picking: { name: 'Fingerpicking', about: 'Thumb on G, index on C, middle on E, ring on A. Aim for notes of the same loudness.' },
  tune: { name: 'Play a tune', about: 'Read the tab one line at a time. Slow it down until you never have to stop.' },
}

const strokes = (pattern: string) => [...pattern] as Stroke[]

const DOWNS = strokes('D-D-D-D-')
const slug = (...names: string[]) => names.join('-').toLowerCase()
const change = (a: string, b: string): Drill => ({
  id: slug(a, b), title: `${a} to ${b}`, skill: 'changes', exercise: { kind: 'strum', bpm: 60, chords: [a, b, a, b], pattern: DOWNS },
})
const strumming = (id: string, title: string, bpm: number, chords: string[], pattern: string): Drill => ({
  id, title, skill: 'strumming', exercise: { kind: 'strum', bpm, chords, pattern: strokes(pattern) },
})
const picking = (id: string, title: string, bpm: number, chords: string[], pattern: string): Drill => ({
  id, title, skill: 'picking', exercise: { kind: 'pick', bpm, chords, pattern },
})

/** Where each note of a simple tune lies, as [string, fret] with strings 0-3 = G C E A */
const NOTES: Record<string, [number, number]> = { C: [1, 0], D: [1, 2], E: [2, 0], F: [2, 1], G: [2, 3], A: [3, 0] }

/** One letter per beat; a dash lets the last note ring */
const tune = (id: string, title: string, letters: string): Drill => ({
  id, title, skill: 'tune',
  exercise: { kind: 'tune', bpm: 70, notes: letters.split(' ').map((l) => (l === '-' ? null : NOTES[l])) },
})

/** Pairs of chords to change between */
export const SWITCHES: [string, string][] = [
  ['C', 'Am'], ['A', 'F'], ['Am', 'F'], ['C', 'G'], ['F', 'G'], ['Am', 'G'], ['C', 'Em'], ['Em', 'Am'], ['A', 'D'], ['D', 'Em'], ['A', 'Em'], ['C', 'Dm'], ['Dm', 'G'], ['F', 'Gm'], ['Am', 'Dm'],
  ['C', 'F'], ['C', 'G7'], ['F', 'G7'], ['G', 'Em'], ['Dm', 'A7'],
]

/** One pair in four orders, so that the change never comes where the fingers expect it */
export const mixesOf = (a: string, b: string): Drill[] => [[a, b, a], [b, a, b], [a, b, b], [a, a, b]].map((order, i) => ({
  id: `mix-${slug(a, b)}-${i + 1}`, title: order.join('  '), skill: 'changes', about: 'Watch the order: it is not the same each time. Say the next chord out loud before you change.',
  exercise: { kind: 'strum', bpm: 60, chords: order, pattern: DOWNS },
}))
export const MIXES = SWITCHES.flatMap(([a, b]) => mixesOf(a, b))

export const DRILLS: Drill[] = [
  ...SWITCHES.map(([a, b]) => change(a, b)),

  strumming('steady-downs', 'On the Beat', 75, ['C', 'Am', 'F', 'G7'], 'D-D-D-D-'),
  strumming('one-and-three', 'The 1 and 3', 75, ['C', 'Am', 'F', 'G7'], 'D---D---'),
  strumming('first-upstroke', 'First Upstroke', 65, ['C', 'C', 'F', 'F'], 'D-D-D-DU'),
  strumming('island-easy', 'Island Strum (Easy)', 65, ['C', 'C', 'F', 'F'], 'D-DU-UD-'),
  strumming('off-beat', 'Shoot ’Em Ups', 60, ['Am', 'Am', 'F', 'F'], '-U-U-U-U'),
  strumming('up-after-2-and-3', 'Up After 2 and 3', 65, ['C', 'Am', 'F', 'C'], 'D-DUDUD-'),
  strumming('down-down-up', 'Down, Down-Up', 70, ['C', 'Am', 'C', 'Am'], 'D-DUD-DU'),
  strumming('down-up', 'Down and Up', 65, ['C', 'C', 'F', 'F'], 'DUDUDUDU'),
  strumming('island', 'The Island Strum', 70, ['C', 'Am', 'F', 'G7'], 'D-DU-UDU'),

  picking('steps', 'One string per beat', 65, ['C', 'Am', 'F', 'C'], 'steps'),
  picking('rising', 'The rising roll', 55, ['C', 'Am', 'F', 'G7'], 'rising'),
  picking('wave', 'Up and back', 55, ['C', 'Am', 'F', 'G7'], 'wave'),
  picking('pinch', 'Pinch and fill', 55, ['C', 'Am', 'F', 'G7'], 'pinch'),
  picking('thumb', 'The alternating thumb', 50, ['F', 'C', 'G7', 'C'], 'thumb'),

  tune('ode', 'Ode to Joy', 'E E F G G F E D C C D E E D D -'),
  tune('mary', 'Mary Had a Little Lamb', 'E D C D E E E - D D D - E G G -'),
  tune('frere', 'Frère Jacques', 'C D E C C D E C E F G - E F G -'),
  tune('twinkle', 'Twinkle, Twinkle, Little Star', 'C C G G A A G - F F E E D D C -'),
]

export const FAVOURITES_DRILL = 'favourites'

/** One bar of each chord marked with a heart, round and round. It takes two to change between. */
export function favouritesDrill(chords: string[]): Drill | undefined {
  if (chords.length < 2) return
  return {
    id: FAVOURITES_DRILL, title: 'Your favourites', skill: 'changes',
    exercise: { kind: 'strum', bpm: 60, chords: chords.length === 2 ? [...chords, ...chords] : chords, pattern: DOWNS },
  }
}

/** Seconds of playing that finish an exercise */
export const GOAL = 60

// Different strides, so the same strumming and picking exercises do not always come together
const STRIDE: Record<Skill, number> = { changes: 1, strumming: 1, picking: 2, tune: 1 }

/** What the day's set is chosen from. Easy Indian songs come round among the strums, and the day's tune is always an Indian one. */
export const DAILY: Drill[] = [
  ...DRILLS.filter((d) => d.skill !== 'tune'),
  ...INDIAN_SONGS.filter((s) => s.skill === 'tune' || s.level === 'beginner'),
]

/** The day's set: one exercise for each skill, the same all day. `today` is YYYY-MM-DD. */
export function dailySet(today: string): Drill[] {
  const day = Math.round(Date.parse(today) / 86_400_000)
  return (Object.keys(SKILLS) as Skill[]).map((skill) => {
    const pool = DAILY.filter((d) => d.skill === skill)
    return pool[(day * STRIDE[skill]) % pool.length]
  })
}
