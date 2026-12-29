/** A small tune for the songs that are only chords and belong to UkeSync, such as First Steps Jam */
import type { Exercise } from '../learn/classes'
import { chordOf } from '../learn/steps'
import type { Chord } from '../types'

const C_STRING = 1, E_STRING = 2, A_STRING = 3
// String and half-beats, for a bar that falls and one that climbs. The last bar comes to rest.
const FOUR = { falls: [[A_STRING, 3], [E_STRING, 1], [C_STRING, 2], [E_STRING, 2]], climbs: [[C_STRING, 2], [E_STRING, 2], [A_STRING, 4]], rests: [[E_STRING, 2], [A_STRING, 2], [C_STRING, 4]] }
const THREE = { falls: [[A_STRING, 2], [E_STRING, 2], [C_STRING, 2]], climbs: [[C_STRING, 4], [E_STRING, 2]], rests: [[C_STRING, 6]] }

/** Every note lies in the chord held at that moment, so it always fits the band */
export function jamTune(exercise: Exercise, chords: Chord[]): Extract<Exercise, { kind: 'tune' }> | undefined {
  if (!('chords' in exercise)) return
  const names = exercise.chords.length < 8 ? [...exercise.chords, ...exercise.chords] : exercise.chords
  const { falls, climbs, rests } = (exercise.meter ?? '4/4') === '4/4' ? FOUR : THREE
  return {
    kind: 'tune', bpm: exercise.bpm, quick: true, meter: exercise.meter, swing: exercise.swing, backing: exercise.backing, harmony: names,
    notes: names.flatMap((name, bar) => {
      const { frets } = chordOf(name, chords)!
      return (bar === names.length - 1 ? rests : bar % 2 ? climbs : falls).flatMap(([string, long]) => [[string, frets[string]] as [number, number], ...Array<null>(long - 1).fill(null)])
    }),
  }
}
