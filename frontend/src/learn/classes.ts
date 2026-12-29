import type { Backing } from '../band'
import type { Beat } from '../types'
import type { Meter } from './meter'
import type { ScaleId } from './scales'

export type Exercise = { bpm: number; meter?: Meter; swing?: boolean; backing?: Backing } & (
  | { kind: 'strings' }
  /** One bar of each chord. `patterns` gives bars a pattern of their own. */
  | { kind: 'strum'; chords: string[]; pattern: Beat[]; patterns?: Beat[][] }
  | { kind: 'pick'; chords: string[]; pattern: string }
  /** Chords for the band alone. The player makes up a melody from the scale. */
  | { kind: 'jam'; chords: string[]; scale: ScaleId }
  /** One [string, fret] per beat, or null to let the last note ring. Strings 0-3 are G C E A */
  | { kind: 'tune'; notes: ([number, number] | null)[]; /** To name the notes by */ scale?: ScaleId; /** Two notes to a beat instead of one */ quick?: boolean; /** Semitones from C up to Sa, to name the notes as swaras */ sa?: number; /** Chords for the band under a quick tune: one to a bar, or several with slashes between */ harmony?: string[] }
)

export interface ClassLesson {
  id: string
  title: string
  goal: string
  steps: string[]
  exercise: Exercise
}

export interface UkuleleClass {
  title: string
  about: string
  lessons: ClassLesson[]
}

const downs: Beat[] = ['D', '-', 'D', '-', 'D', '-', 'D', '-']
const downUps: Beat[] = ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U']
const island: Beat[] = ['D', '-', 'D', 'U', '-', 'U', 'D', 'U']

const [G, C, E, A] = [0, 1, 2, 3]

export const CLASSES: UkuleleClass[] = [
  {
    title: 'Meet your ukulele',
    about: 'Hold it, tune it, read it.',
    lessons: [
      {
        id: 'tune-up', title: 'Hold it and tune it', goal: 'All four strings match the sounds here.',
        steps: [
          'Rest the ukulele against your chest and hold it lightly with your strumming forearm. Your other hand should barely carry any weight.',
          'From the string nearest your chin to the one nearest the floor, the strings are G, C, E and A.',
          'Click a string below, pluck the same one on your ukulele, and turn its peg until the two sound the same.',
          'If you go too high, loosen the string below the note and come back up to it. It stays in tune longer that way.',
        ],
        exercise: { kind: 'strings', bpm: 60 },
      },
      {
        id: 'read-tab', title: 'Read tab with a tune', goal: 'Play the opening of Twinkle, Twinkle, Little Star.',
        steps: [
          'Tab has one line per string, with A at the top and G at the bottom. The picture of the neck uses the same order.',
          'A number is the fret to press. 0 means play the string open.',
          'Press just behind the fret wire, on the side nearer the tuning pegs. Pressing on top of the wire buzzes.',
          'Pluck each note with your thumb. Go slowly enough that you never have to stop.',
        ],
        exercise: {
          kind: 'tune', bpm: 70,
          notes: [
            [C, 0], [C, 0], [G, 0], [G, 0], [A, 0], [A, 0], [G, 0], null,
            [E, 1], [E, 1], [E, 0], [E, 0], [C, 2], [C, 2], [C, 0], null,
          ],
        },
      },
    ],
  },
  {
    title: 'First chords',
    about: 'Four shapes that cover hundreds of songs.',
    lessons: [
      {
        id: 'c-am', title: 'C and Am', goal: 'Change between them without pausing.',
        steps: [
          'C is one finger: ring finger, third fret of the A string.',
          'Am is one finger too: middle finger, second fret of the G string.',
          'Strum down with the nail of your index finger, over the place where the neck meets the body.',
          'In the last beat of each bar, start moving to the next chord. Keeping time matters more than a perfect chord.',
        ],
        exercise: { kind: 'strum', bpm: 60, chords: ['C', 'C', 'Am', 'Am'], pattern: downs },
      },
      {
        id: 'add-f', title: 'Add F', goal: 'Keep one finger still while you change.',
        steps: [
          'Start from Am. Leave your middle finger where it is.',
          'Add your index finger on the first fret of the E string. That is F.',
          'Going back to Am, lift only the index finger. A finger that stays put is an anchor, and it makes changes quicker.',
        ],
        exercise: { kind: 'strum', bpm: 60, chords: ['Am', 'F', 'Am', 'F'], pattern: downs },
      },
      {
        id: 'four-chords', title: 'The four-chord loop', goal: 'Play C, Am, F and G7 round and round.',
        steps: [
          'G7 is a small triangle: index on the first fret of the E string, middle on the second fret of C, ring on the second fret of A.',
          'Moving from F to G7, your index finger stays on the same fret of the same string. Pivot the others around it.',
          'Play the loop slowly. Raise the tempo by 5 only after four clean rounds.',
        ],
        exercise: { kind: 'strum', bpm: 65, chords: ['C', 'Am', 'F', 'G7'], pattern: downs },
      },
    ],
  },
  {
    title: 'Strumming',
    about: 'Keep the hand moving and the song follows.',
    lessons: [
      {
        id: 'down-up', title: 'Down and up', goal: 'An even strum on every half-beat.',
        steps: [
          'Count "one and two and three and four and". Go down on the numbers and up on every "and".',
          'Swing from the wrist, as if shaking water off your hand.',
          'Up-strums are lighter. Catching only the A, E and C strings is fine.',
        ],
        exercise: { kind: 'strum', bpm: 65, chords: ['C', 'C', 'F', 'F'], pattern: downUps },
      },
      {
        id: 'island', title: 'The island strum', goal: 'Down, down-up, up-down-up.',
        steps: [
          'Keep your hand swinging down and up exactly as before.',
          'On beat three, let the hand go down without touching the strings. That missed strum gives the pattern its lift.',
          'Say it out loud as you play: down, down-up, up-down-up.',
        ],
        exercise: { kind: 'strum', bpm: 70, chords: ['C', 'Am', 'F', 'G7'], pattern: island },
      },
    ],
  },
  {
    title: 'Fingerpicking',
    about: 'One finger for each string.',
    lessons: [
      {
        id: 'picking-hand', title: 'Set up your picking hand', goal: 'Four clear, even notes.',
        steps: [
          'Give each string its own finger: thumb on G, index on C, middle on E, ring on A.',
          'Rest your little finger on the body if it helps you stay steady.',
          'Pluck by curling the fingertip towards your palm. The thumb pushes down, towards the floor.',
          'Hold a C chord and play one string per beat. Listen for four notes of the same loudness.',
        ],
        exercise: { kind: 'pick', bpm: 60, chords: ['C'], pattern: 'steps' },
      },
      {
        id: 'rising-roll', title: 'The rising roll', goal: 'A smooth G, C, E, A across two chords.',
        steps: [
          'Now play two notes per beat: thumb, index, middle, ring, then again.',
          'Rest all four fingertips on their strings before you start. Each one then only has to leave.',
          'Hold each chord shape for the whole bar, so the notes ring into each other.',
        ],
        exercise: { kind: 'pick', bpm: 55, chords: ['C', 'Am', 'C', 'Am'], pattern: 'rising' },
      },
      {
        id: 'pinch', title: 'Pinch and fill', goal: 'Two strings together, then the middle ones.',
        steps: [
          'Pluck the G and A strings at the same moment, thumb and ring finger closing towards each other.',
          'Fill the gap with index, middle, index.',
          'The pinch falls on beats one and three. Make it slightly louder than the rest.',
        ],
        exercise: { kind: 'pick', bpm: 55, chords: ['C', 'Am', 'F', 'G7'], pattern: 'pinch' },
      },
      {
        id: 'thumb', title: 'The alternating thumb', goal: 'A steady thumb under a moving tune.',
        steps: [
          'The thumb plays every beat, swapping between G and C. Practise that alone first.',
          'Add the middle finger on E, then the ring finger on A, on the "ands".',
          'If it falls apart, go back to the thumb alone, then add one finger at a time.',
        ],
        exercise: { kind: 'pick', bpm: 50, chords: ['F', 'C', 'G7', 'C'], pattern: 'thumb' },
      },
    ],
  },
  {
    title: 'Go further',
    about: 'New shapes, then your own songs.',
    lessons: [
      {
        id: 'key-of-g', title: 'G, Em and D', goal: 'A second family of chords.',
        steps: [
          'G is a triangle pointing towards the body: index on C, middle on A, ring on E.',
          'Em walks down like stairs: ring, middle, index on the C, E and A strings.',
          'D packs three fingers into the second fret. If they do not fit, lay one finger flat across all three strings.',
        ],
        exercise: { kind: 'strum', bpm: 60, chords: ['G', 'Em', 'C', 'D'], pattern: downs },
      },
      {
        id: 'first-barre', title: 'Your first barre: Bb', goal: 'Every string of Bb rings.',
        steps: [
          'Lay your index finger flat over the E and A strings at the first fret.',
          'Add your middle finger on the second fret of C, and your ring finger on the third fret of G.',
          'Roll the index slightly onto its side, and pull back gently with your arm rather than squeezing with your thumb.',
          'Stop if your hand aches. Barres come from a few minutes a day, not one long session.',
        ],
        exercise: { kind: 'strum', bpm: 55, chords: ['F', 'A#', 'F', 'C7'], pattern: downs },
      },
    ],
  },
]

export const ALL_LESSONS = CLASSES.flatMap((c) => c.lessons)
