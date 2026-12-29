/** Short ways of writing tunes down, in half-beats */
import { placeOf } from './indianSongs'

export type Notes = ([number, number] | null)[]

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const held = (note: [number, number] | null, length: string) => [note, ...Array<null>(Number(length || 1) - 1).fill(null)]

/** Reads a melody such as "C2 F#1 c4 -2": a note, then how many half-beats it lasts. Small letters are the octave above, and a dash is a rest. */
export const melody = (text: string): Notes => text.split(/[\s|]+/).filter(Boolean).flatMap((word) => {
  const [, letter, bend, length] = /^([A-Ga-g-])([#b]?)(\d*)$/.exec(word) ?? []
  if (!letter) throw new Error(`Not a note: ${word}`)
  if (letter === '-') return held(null, length)
  const up = letter !== letter.toUpperCase() ? 12 : 0
  return held(placeOf(60 + LETTERS[letter.toUpperCase()] + up + (bend === '#' ? 1 : bend ? -1 : 0)), length)
})

/** Reads places on the neck such as "C0 E3*4": string, fret, and how many half-beats it lasts, or two */
export const frets = (text: string): Notes => text.split(/[\s|]+/).filter(Boolean).flatMap((word) => {
  const [, string, fret, length] = /^([GCEA])(\d+)(?:\*(\d))?$/.exec(word) ?? []
  if (!string) throw new Error(`Not a place on the neck: ${word}`)
  return held(['GCEA'.indexOf(string), Number(fret)], length ?? '2')
})
