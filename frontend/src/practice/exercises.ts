import type { Exercise } from '../learn/classes'
import type { Stroke } from '../types'

export type Skill = 'changes' | 'strumming' | 'picking' | 'tune'

export interface Drill {
  id: string
  skill: Skill
  title: string
  exercise: Exercise
}

export const SKILLS: Record<Skill, { name: string; about: string }> = {
  changes: { name: 'Chord changes', about: 'Start moving on the last beat, so the new chord lands on time. Keep going if one buzzes.' },
  strumming: { name: 'Strumming', about: 'Keep your hand swinging down and up, even when it misses the strings on purpose.' },
  picking: { name: 'Fingerpicking', about: 'Thumb on G, index on C, middle on E, ring on A. Aim for notes of the same loudness.' },
  tune: { name: 'Play a tune', about: 'Read the tab one line at a time. Slow it down until you never have to stop.' },
}

const strokes = (pattern: string) => [...pattern] as Stroke[]

const change = (id: string, title: string, a: string, b: string): Drill => ({
  id, title, skill: 'changes', exercise: { kind: 'strum', bpm: 60, chords: [a, b, a, b], pattern: strokes('D-D-D-D-') },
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

export const DRILLS: Drill[] = [
  change('c-am', 'C and Am', 'C', 'Am'),
  change('am-f', 'Am and F', 'Am', 'F'),
  change('c-f', 'C and F', 'C', 'F'),
  change('c-g7', 'C and G7', 'C', 'G7'),
  change('f-g7', 'F and G7', 'F', 'G7'),
  change('g-em', 'G and Em', 'G', 'Em'),
  change('dm-a7', 'Dm and A7', 'Dm', 'A7'),

  strumming('steady-downs', 'Steady down-strums', 75, ['C', 'Am', 'F', 'G7'], 'D-D-D-D-'),
  strumming('down-up', 'Down and up', 65, ['C', 'C', 'F', 'F'], 'DUDUDUDU'),
  strumming('down-down-up', 'Down, down-up', 70, ['C', 'Am', 'C', 'Am'], 'D-DUD-DU'),
  strumming('island', 'The island strum', 70, ['C', 'Am', 'F', 'G7'], 'D-DU-UDU'),
  strumming('off-beat', 'Off-beat ups', 60, ['Am', 'Am', 'F', 'F'], '-U-U-U-U'),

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
    exercise: { kind: 'strum', bpm: 60, chords: chords.length === 2 ? [...chords, ...chords] : chords, pattern: strokes('D-D-D-D-') },
  }
}

/** Seconds of playing that finish an exercise */
export const GOAL = 60

// Different strides, so the same strumming and picking exercises do not always come together
const STRIDE: Record<Skill, number> = { changes: 1, strumming: 1, picking: 2, tune: 1 }

/** The day's set: one exercise for each skill, the same all day. `today` is YYYY-MM-DD. */
export function dailySet(today: string): Drill[] {
  const day = Math.round(Date.parse(today) / 86_400_000)
  return (Object.keys(SKILLS) as Skill[]).map((skill) => {
    const pool = DRILLS.filter((d) => d.skill === skill)
    return pool[(day * STRIDE[skill]) % pool.length]
  })
}
