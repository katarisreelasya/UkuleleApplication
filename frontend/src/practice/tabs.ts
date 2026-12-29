/** Tab exercises, sorted into groups. Every melody here is an old tune that belongs to everyone. */
import { DRILLS, type Drill } from './exercises'
import { placeOf, TRADITIONAL } from './indianSongs'

type Notes = ([number, number] | null)[]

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

const tab = (id: string, title: string, bpm: number, notes: Notes, about?: string, waltz = false): Drill => ({
  id: `tab-${id}`, title, skill: 'tune', about, exercise: { kind: 'tune', bpm, quick: true, notes, meter: waltz ? '3/4' : '4/4' },
})

/** The same frets on each string in turn, from G to A */
const onEach = (...numbers: number[]) => frets([...'GCEA'].map((s) => numbers.map((n) => s + n).join(' ')).join(' '))

const TANNENBAUM = 'F3 F1 F6 G2 | A3 A1 A6 A2 | G2 A2 Bb4 E4'
const GREENSLEEVES = 'Bb4 c2 | d3 eb1 d2 | c4 A2 | F3 G1 A2'

export interface TabGroup { id: string; name: string; about: string; drills: Drill[] }

export const TABS: TabGroup[] = [
  {
    id: 'tabs-basics', name: 'Tab Basics', about: 'Learn to read tab: strings, frets, counts and rests.', drills: [
      tab('open-strings', 'Open Strings', 70, frets('G0 G0 G0 G0 C0 C0 C0 C0 E0 E0 E0 E0 A0 A0 A0 A0'), 'Each line of tab is a string, and 0 means open. Pluck each string four times.'),
      tab('first-frets', 'First Frets', 65, frets('C0 C2 C0 C2 E0 E1 E3 E1 A0 A2 A3 A2 E3 E1 E0 C0*2'), 'The number is the fret to press. Use your index finger for fret 1, middle for 2 and ring for 3.'),
      tab('hot-cross-buns', 'Hot Cross Buns', 70, melody('E2 D2 C4 | E2 D2 C4 | C1 C1 C1 C1 D1 D1 D1 D1 | E2 D2 C4'), 'Three notes make a whole song.'),
      tab('crossing-strings', 'Crossing Strings', 65, frets('C0 E0 A0 E0 C2 E1 A0 E1 C0 E3 A2 E3 C0 E0 A3 C0'), 'Look ahead to the next string while the last note rings.'),
      tab('long-and-short', 'Long and Short Notes', 65, frets('C0*4 E0*4 | C0 C2 E0*4 | E3*4 E1*4 | E0 C2 C0*4'), 'A gap in the tab means the last note rings on. Long notes here last two beats, and short ones last one.'),
      tab('eighth-notes', 'Eighth Notes', 60, frets('C0*1 C0*1 C2*1 C2*1 E0 E0 | E1*1 E1*1 E3*1 E3*1 A0 A0 | A0*1 A0*1 E3*1 E3*1 E1 E1 | E0*1 E0*1 C2*1 C2*1 C0*4'), 'Two notes to a beat. Count 1 and 2 and.'),
      tab('waltz-time', 'Waltz Time', 90, frets('C0 E0 E0 | C0 E1 E1 | C2 E3 E3 | C0 E0 E0 | A0 E1 E1 | E3 C2 C2 | E0 C2 E1 | C0*6'), 'Three beats in a bar, with the first a little stronger: ONE, two, three.', true),
    ],
  },
  {
    id: 'tabs-workouts', name: 'Finger Workouts', about: 'Warm up all four fingers and build strength and reach.', drills: [
      tab('spider-1234', 'Spider 1-2-3-4', 60, onEach(1, 2, 3, 4), 'One finger for each fret. Keep each finger down until the string is finished.'),
      tab('spider-4321', 'Spider 4-3-2-1', 60, onEach(4, 3, 2, 1), 'Start with your little finger, with the others already waiting on their frets.'),
      tab('finger-pairs', 'Finger Pairs', 60, frets('G1 G2 G1 G2 C2 C3 C2 C3 E3 E4 E3 E4 A2 A4 A2 A4'), 'Two fingers take turns on each string. Ring and little finger are the hardest pair.'),
      tab('stretch-and-skip', 'Stretch and Skip', 55, frets('G1 G4 E1 E4 C1 C4 A1 A4 G1 G4 E1 E4 C1 C4 A1 A4'), 'Reach from index to little finger, and jump over a string each time. Stop if your hand hurts.'),
      tab('spider-1324', 'Spider 1-3-2-4', 55, onEach(1, 3, 2, 4), 'The order is mixed, so each finger has to move by itself.'),
    ],
  },
  {
    id: 'tabs-scales', name: 'Scales', about: 'Scales near the nut, up and back down.', drills: [
      tab('c-major', 'C Major', 70, melody('C2 D2 E2 F2 G2 A2 B2 c2 B2 A2 G2 F2 E2 D2 C4'), 'Do, re, mi, from the open C string to fret 3 on the A string.'),
      tab('c-pentatonic', 'C Major Pentatonic', 70, melody('C2 D2 E2 G2 A2 c2 A2 G2 E2 D2 C4 E2 G2 C4'), 'Five notes that always sound good together.'),
      tab('f-major', 'F Major, from C', 70, melody('C2 D2 E2 F2 G2 A2 Bb2 c2 Bb2 A2 G2 F2 E2 D2 C4'), 'Like C major, but with B flat on fret 1 of the A string.'),
      tab('g-major', 'G Major, from D', 70, melody('D2 E2 F#2 G2 A2 B2 c2 d2 c2 B2 A2 G2 F#2 E2 D4'), 'F sharp is on fret 2 of the E string.'),
      tab('d-minor', 'D Minor', 70, melody('D2 E2 F2 G2 A2 Bb2 c2 d2 c2 Bb2 A2 G2 F2 E2 D4'), 'A sadder sound, starting on fret 2 of the C string.'),
      tab('c-blues', 'C Blues', 65, melody('C2 Eb2 F2 F#2 G2 Bb2 c4 | Bb2 G2 F#2 F2 Eb2 C2 C4'), 'The fourth note only passes through. Lean on it, then move on.'),
    ],
  },
  { id: 'tabs-fingerpicking', name: 'Fingerpicking', about: 'Hold a chord and pick it one string at a time.', drills: DRILLS.filter((d) => d.skill === 'picking') },
  {
    id: 'tabs-melodies', name: 'Melodies', about: 'Well-known tunes note by note, with Indian ones among them.', drills: [
      ...DRILLS.filter((d) => d.skill === 'tune'),
      tab('london-bridge', 'London Bridge', 80, melody('G3 A1 G2 F2 | E2 F2 G4 | D2 E2 F4 | E2 F2 G4 | G3 A1 G2 F2 | E2 F2 G4 | D4 G4 | E2 C6')),
      tab('au-clair', 'Au Clair de la Lune', 80, melody('F2 F2 F2 G2 | A4 G4 | F2 A2 G2 G2 | F8 | G2 G2 G2 G2 | D4 D4 | G2 F2 E2 D2 | C8 | F2 F2 F2 G2 | A4 G4 | F2 A2 G2 G2 | F8')),
      tab('happy-birthday', 'Happy Birthday', 90, melody('-4 C1 C1 | D2 C2 F2 | E4 C1 C1 | D2 C2 G2 | F4 C1 C1 | c2 A2 F2 | E2 D2 Bb1 Bb1 | A2 F2 G2 | F6'), undefined, true),
      ...TRADITIONAL,
    ],
  },
  {
    id: 'tabs-classics', name: 'Classics & Riffs', about: 'Famous themes, and a riff to loop.', drills: [
      tab('fur-elise', 'Für Elise', 60, melody('-4 e1 d#1 | e1 d#1 e1 B1 d1 c1 | A3 C1 E1 A1 | B3 E1 G#1 B1 | c3 E1 e1 d#1 | e1 d#1 e1 B1 d1 c1 | A3 C1 E1 A1 | B3 E1 c1 B1 | A6'), 'Beethoven’s opening. The highest note is fret 7 on the A string.', true),
      tab('mountain-king', 'In the Hall of the Mountain King', 80, melody('D1 E1 F1 G1 A1 F1 A2 | G#1 E1 G#2 G1 Eb1 G2 | D1 E1 F1 G1 A1 F1 A1 d1 | c1 A1 F1 A1 c4'), 'Grieg’s theme. Start slowly, and go a little faster each time round.'),
      tab('greensleeves', 'Greensleeves', 110, melody(`-4 G2 | ${GREENSLEEVES} | Bb4 G2 | G3 F#1 G2 | A4 F#2 | D4 G2 | ${GREENSLEEVES} | Bb3 A1 G2 | F#3 E1 F#2 | G6 | -6`), undefined, true),
      tab('minuet', 'Minuet', 90, melody('A2 D1 E1 F#1 G1 | A2 D2 D2 | B2 G1 A1 B1 c#1 | d2 D2 D2 | G2 A1 G1 F#1 E1 | F#2 G1 F#1 E1 D1 | C#2 D1 E1 F#1 D1 | E6 | A2 D1 E1 F#1 G1 | A2 D2 D2 | B2 G1 A1 B1 c#1 | d2 D2 D2 | G2 A1 G1 F#1 E1 | F#2 G1 F#1 E1 D1 | E2 F#1 E1 D1 C#1 | D6'), 'By Petzold, and long thought to be by Bach.', true),
      tab('can-can', 'The Can-Can', 80, melody('C8 | D1 F1 E1 D1 G2 G2 | G1 A1 E1 F1 D2 D2 | D1 F1 E1 D1 C1 c1 B1 A1 | G1 F1 E1 D1 C4'), 'Offenbach’s dance. Learn it slowly first.'),
      tab('boogie', 'Boogie Riff', 80, melody('C2 E2 G2 A2 | Bb2 A2 G2 E2 | F2 A2 c2 d2 | c2 A2 G2 E2'), 'A walking line to play round and round.'),
    ],
  },
  {
    id: 'tabs-holiday', name: 'Holiday Tabs', about: 'Festive tunes to learn note by note.', drills: [
      tab('jingle-bells', 'Jingle Bells', 90, melody('E2 E2 E4 | E2 E2 E4 | E2 G2 C3 D1 | E8 | F2 F2 F3 F1 | F2 E2 E2 E1 E1 | E2 D2 D2 E2 | D4 G4 | E2 E2 E4 | E2 E2 E4 | E2 G2 C3 D1 | E8 | F2 F2 F3 F1 | F2 E2 E2 E1 E1 | G2 G2 F2 D2 | C8')),
      tab('we-wish-you', 'We Wish You a Merry Christmas', 100, melody('-4 C2 | F2 F1 G1 F1 E1 | D2 D2 D2 | G2 G1 A1 G1 F1 | E2 C2 C2 | A2 A1 Bb1 A1 G1 | F2 D2 C1 C1 | D2 G2 E2 | F4 C2 | F2 F2 F2 | E4 E2 | F2 E2 D2 | C4 G2 | A2 G2 F2 | c2 C2 C1 C1 | D2 G2 E2 | F6'), undefined, true),
      tab('deck-the-halls', 'Deck the Halls', 90, melody('A3 G1 F#2 E2 | D2 E2 F#2 D2 | E1 F#1 G1 E1 F#3 E1 | D2 C#2 D4 | A3 G1 F#2 E2 | D2 E2 F#2 D2 | E1 F#1 G1 E1 F#3 E1 | D2 C#2 D4 | E3 F#1 G2 E2 | F#3 G1 A2 E2 | F#1 G#1 A2 B1 c#1 d2 | c#2 B2 A4 | A3 G1 F#2 E2 | D2 E2 F#2 D2 | B1 B1 B1 B1 A3 G1 | F#2 E2 D4')),
      tab('o-tannenbaum', 'O Tannenbaum', 110, melody(`-4 C2 | ${TANNENBAUM} | G4 F6 c2 | c2 A2 d6 c2 | c2 Bb2 Bb6 Bb2 | Bb2 G2 c6 Bb2 | Bb2 A2 A6 C2 | ${TANNENBAUM} | G4 F8`), undefined, true),
      tab('come-all-ye-faithful', 'O Come, All Ye Faithful', 90, melody('-6 G2 | G4 D2 G2 | A4 D4 | B2 A2 B2 c2 | B4 A2 G2 | G4 F#2 E2 | F#2 G2 A2 B2 | F#4 E3 D1 | D8 | d4 c2 B2 | c4 B4 | A2 B2 G2 A2 | F#3 E1 D2 G2 | G2 F#2 G2 A2 | G4 D2 B2 | B2 A2 B2 c2 | B4 A2 B2 | c2 B2 A2 G2 | F#4 G2 c2 | B4 A3 G1 | G8')),
    ],
  },
]

export const TAB_DRILLS = TABS.flatMap((g) => g.drills)
