import type { Exercise } from '../learn/classes'
import type { Beat, Song } from '../types'
import type { Drill } from './exercises'

export const LANGUAGES = ['Telugu', 'Hindi', 'Tamil'] as const
export type Language = (typeof LANGUAGES)[number]

export interface IndianSong extends Drill {
  language: Language
  /** The film, or who made the tune */
  from: string
  level: NonNullable<Song['level']>
  /** Semitones from the easy chords written here up to the key of the recording. Only film songs have one. */
  up?: number
}

const PATTERNS = { island: 'D-DU-UDU', ballad: 'D-D-DUDU', lively: 'D-DUDUDU', slow: 'D---D-DU' }

/**
 * Chords to strum under a film song: only their order, from published chord charts, and moved to an easy key.
 * The tempo and the key are those measured from the film recordings by Tunebat, SongBPM, Chordify and ChordU. Where they
 * count a slow song at double speed, this is the slower count, which keeps time with the recording just as well.
 * The charts have no bar lines, so a bar to each chord is our layout. The words and the melody are not here.
 */
const strum = (
  language: Language, id: string, title: string, from: string, level: IndianSong['level'], bpm: number, up: number, chords: string, pattern: keyof typeof PATTERNS, note = '',
): IndianSong => ({
  id: `${language.toLowerCase()}-${id}`, skill: 'strumming', title, language, from, level, up,
  about: `${from}. Chords to strum while you sing, from a published chord chart, at the speed of the recording.${note && ` ${note}`}`,
  exercise: { kind: 'strum', bpm, backing: 'filmi', chords: chords.split(' '), pattern: [...PATTERNS[pattern]] as Beat[] },
})

const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
/** The same chords some semitones higher, for playing in the key of the recording */
export const higher = (chords: string[], up: number) => chords.map((name) => {
  const [, root, kind] = /^([A-G]#?)(.*)$/.exec(name)!
  return ROOTS[(ROOTS.indexOf(root) + up) % 12] + kind
})

const LOW = [60, 64, 69]
/** Where a note lies on the C, E and A strings, as [string, fret] */
export function placeOf(midi: number): [number, number] {
  const string = LOW.findLastIndex((open) => midi >= open)
  if (string < 0) throw new Error(`Too low for a ukulele: ${midi}`)
  return [string + 1, midi - LOW[string]]
}

const SWARAS: Record<string, number> = { S: 0, R1: 1, R2: 2, G2: 3, G3: 4, M1: 5, M2: 6, P: 7, D1: 8, D2: 9, N2: 10, N3: 11 }
/** Reads swaras such as "S R2 G3 - P S'". A dash lets the last one ring, a dot is the octave below and ' the one above. */
export const swaras = (text: string, sa: number): Extract<Exercise, { kind: 'tune' }>['notes'] =>
  text.split(/[\s|]+/).filter(Boolean).map((word) => {
    if (word === '-') return null
    const [, name, octave] = /^([SRGMPDN]\d?)([.']?)$/.exec(word) ?? []
    if (!(name in SWARAS)) throw new Error(`Not a swara: ${word}`)
    return placeOf(60 + sa + SWARAS[name] + (octave === '.' ? -12 : octave ? 12 : 0))
  })

export const FILM_SONGS: IndianSong[] = [
  strum('Telugu', 'vachindamma', 'Vachindamma', 'Geetha Govindam', 'intermediate', 124, 3, 'C Em Am G', 'island'),
  strum('Telugu', 'inthandham', 'Inthandham', 'Sita Ramam', 'intermediate', 100, 4, 'C Em Am G C Em Am G', 'ballad'),
  strum('Telugu', 'uppenantha', 'Uppenantha', 'Arya 2', 'beginner', 86, 0, 'Am C F G', 'ballad'),
  strum('Telugu', 'adiga-adiga', 'Adiga Adiga', 'Ninnu Kori', 'intermediate', 65, 10, 'Am F C G Am F C E7', 'slow'),
  strum('Telugu', 'telisane-na-nuvve', 'Telisane Na Nuvve', 'Arjun Reddy', 'intermediate', 61, 8, 'Am F Dm Am Am F Dm G', 'island'),
  strum('Telugu', 'life-of-ram', 'The Life of Ram', 'Jaanu', 'beginner', 90, 7, 'Am G F G', 'lively', 'This is the loop of the opening.'),

  strum('Telugu', 'o-cheliya', 'O Cheliya', 'Premikudu', 'beginner', 129, 3, 'C Am F C C G F C', 'island', 'These are the chords the verse opens with.'),
  strum('Telugu', 'new-york-nagaram', 'New York Nagaram', 'Nuvvu Nenu Prema', 'beginner', 127, 0, 'Am F C G', 'slow'),
  strum('Telugu', 'gali-valuga', 'Gali Valuga', 'Agnyaathavaasi', 'intermediate', 110, 3, 'Am Am Dm Em', 'island'),

  strum('Hindi', 'raabta', 'Raabta', 'Agent Vinod', 'beginner', 118, 0, 'C Am C Am F F G G', 'ballad'),
  strum('Hindi', 'papa-kehte-hain', 'Papa Kehte Hain', 'Qayamat Se Qayamat Tak', 'beginner', 91, 0, 'C Am F G', 'lively'),
  strum('Hindi', 'tum-hi-ho', 'Tum Hi Ho', 'Aashiqui 2', 'intermediate', 94, 8, 'Am Am F F G G Em F', 'slow'),
  strum('Hindi', 'channa-mereya', 'Channa Mereya', 'Ae Dil Hai Mushkil', 'beginner', 90, 0, 'Am Am F F Dm Dm C G', 'island'),
  strum('Hindi', 'give-me-some-sunshine', 'Give Me Some Sunshine', '3 Idiots', 'beginner', 98, 0, 'C G C G C G F G', 'island'),
  strum('Hindi', 'baarishein', 'Baarishein', 'Anuv Jain', 'beginner', 79, 2, 'C C Am Am F F Dm G', 'island'),
  strum('Hindi', 'dil-diyan-gallan', 'Dil Diyan Gallan', 'Tiger Zinda Hai', 'beginner', 105, 2, 'C F G C', 'ballad'),
  strum('Hindi', 'kal-ho-naa-ho', 'Kal Ho Naa Ho', 'Kal Ho Naa Ho', 'intermediate', 82, 0, 'C Em C Em F C F C', 'ballad', 'One quick passing chord, Gm7 before the last C, is left out.'),
  strum('Hindi', 'tujhe-kitna-chahne-lage', 'Tujhe Kitna Chahne Lage', 'Kabir Singh', 'intermediate', 73, 4, 'G Em C D', 'ballad'),
  strum('Hindi', 'ae-dil-hai-mushkil', 'Ae Dil Hai Mushkil', 'Ae Dil Hai Mushkil', 'intermediate', 62, 6, 'Am F Dm Em', 'slow'),
  strum('Hindi', 'mile-ho-tum', 'Mile Ho Tum Humko', 'Fever', 'beginner', 80, 0, 'Am G F Am', 'slow'),
  strum('Hindi', 'gulabi-aankhen', 'Gulabi Aankhen', 'The Train', 'intermediate', 108, 0, 'Am G F E7', 'lively'),
  strum('Hindi', 'pehla-nasha', 'Pehla Nasha', 'Jo Jeeta Wohi Sikandar', 'beginner', 77, 5, 'C Am F G', 'ballad', 'These are the chords of the music between the verses.'),

  strum('Tamil', 'mundhinam-parthene', 'Mundhinam Parthene', 'Vaaranam Aayiram', 'beginner', 97, 11, 'C C Dm G', 'island', 'These are the chords the verse opens with.'),
  strum('Tamil', 'vaseegara', 'Vaseegara', 'Minnale', 'intermediate', 72, 2, 'Am Em F G', 'ballad', 'These are the chords of the opening music.'),
  strum('Tamil', 'po-nee-po', 'Po Nee Po', '3', 'intermediate', 90, 0, 'Am C Dm Em', 'slow'),
  strum('Tamil', 'kannaana-kanney', 'Kannaana Kanney', 'Viswasam', 'beginner', 97, 3, 'C Am F C', 'ballad', 'These are the chords of the opening music.'),
  strum('Tamil', 'jolly-o-gymkhana', 'Jolly O Gymkhana', 'Beast', 'intermediate', 93, 0, 'G G Am D G G Am G', 'lively'),
  strum('Tamil', 'malargal-kaettaen', 'Malargal Kaettaen', 'OK Kanmani', 'advanced', 84, 0, 'C G7 C7 Gm', 'slow', 'We could not confirm these chords against the recording, so trust your ear.'),
  strum('Tamil', 'yaen-ennai-pirindhaai', 'Yaen Ennai Pirindhaai', 'Adithya Varma', 'beginner', 76, 1, 'F Am G C', 'ballad'),
  strum('Tamil', 'ennai-vittu', 'Ennai Vittu Uyir Ponalum', 'Love Today', 'beginner', 71, 3, 'Am G Am G F C F C', 'ballad'),
  strum('Tamil', 'kaarkuzhal-kadavaiye', 'Kaarkuzhal Kadavaiye', 'Vadachennai', 'intermediate', 65, 7, 'Am G Em F', 'lively'),
  strum('Tamil', 'thendral-vandhu', 'Thendral Vandhu Theendum', 'Avatharam', 'intermediate', 65, 0, 'Am Em Am Am', 'slow', 'These are the chords the verse opens with.'),
  strum('Tamil', 'thaabangale', 'Thaabangale', '96', 'intermediate', 88, 3, 'Am F E7 Am', 'slow', 'These are the chords of the verse.'),
]

/** Old tunes, two swaras to a beat, from printed notation */
const melody = (
  language: Language, id: string, title: string, from: string, level: IndianSong['level'], bpm: number, sa: number, beats: 3 | 4, about: string, notes: string,
): IndianSong => ({
  id: `${language.toLowerCase()}-${id}`, skill: 'tune', title, language, from, level, about,
  exercise: { kind: 'tune', bpm, quick: true, sa, meter: beats === 3 ? '3/4' : '4/4', backing: beats === 3 ? 'rupakam' : 'keherwa', notes: swaras(notes, sa) },
})

const NILA = 'S S G3 M1 P P P - P P - D2 M1 M1 G3 -'
const NILA_2 = 'P P N3 D2 P D2 P - R2 G3 M1 P M1 M1 G3 -'
const RAGHUPATI = 'S N3. S R2 S - N2. D2. N2. - R2 S R2 M1 G3 M1 | R2 G2 - R2 S - D2. N2. S G2 R2 G2 S - - -'
export const TRADITIONAL: IndianSong[] = [
  melody('Telugu', 'samba-sivayanave', 'Samba Sivayanave', 'Swarajathi in Khamas', 'intermediate', 65, 0, 4,
    'A swarajathi that every Carnatic student learns, in raga Khamas. Two notes to a beat.',
    `S' - - - S' - N2 - D2 - P - - M1 G3 - | M1 - - - - - G3 - M1 - P - D2 - N2 -
     S' - - R2' N2 - - S' D2 - - N2 P - - D2 | M1 - - P M1 - - G3 M1 - - P D2 - - N2
     S' - R2' - S' N2 N2 - S' - N2 D2 D2 - N2 - | D2 P M1 - D2 - M1 G3 S M1 - G3 M1 P D2 N2`),
  melody('Telugu', 'raravenu', 'Raravenu Gopabala', 'Swarajathi in Bilahari', 'intermediate', 65, 3, 4,
    'The opening of a swarajathi in raga Bilahari. It climbs to fret 8 on the A string, so slide your hand up in good time.',
    `S - - R2 G3 - P - D2 - S' - N3 - D2 - | P - D2 P M1 G3 R2 S R2 S N3. D2. S - - -
     S - - R2 G3 - P - M1 - - G3 P - D2 - | R2' - - S' N3 - - D2 P - - M1 G3 - - R2`),
  melody('Hindi', 'raghupati-raghav', 'Raghupati Raghav', 'Traditional bhajan', 'beginner', 65, 3, 4,
    'The bhajan sung on Gandhi’s salt march. The first part comes twice. Two quick turns are made simpler here.',
    [RAGHUPATI, RAGHUPATI, "S G3 G3 G3 G3 - G3 - S - G3 S M1 - - - | R2 M1 - M1 P - D1 P M1 - G2 R2 S - - -"].join(' ')),
  melody('Tamil', 'nila-nila', 'Nila Nila Odi Vaa', 'Traditional rhyme', 'beginner', 60, 0, 4,
    'The moon rhyme that Tamil children grow up with. A good first tune.',
    [NILA, NILA, NILA_2, NILA_2, NILA, NILA].join(' ')),
  melody('Tamil', 'sri-gananatha', 'Sri Gananatha', 'Geetham by Purandara Dasa', 'intermediate', 50, 0, 3,
    'Also called Lambodara. One of the first songs in Carnatic lessons, in Sanskrit, in raga Malahari.',
    `M1 P D1 S' S' R1' | R1' S' D1 P M1 P | R1 M1 P D1 M1 P | D1 P M1 G3 R1 S
     S R1 M1 - G3 R1 | S R1 G3 R1 S - | R1 M1 P D1 M1 P | D1 P M1 G3 R1 S | S R1 M1 - G3 R1 | S R1 G3 R1 S -`),
  melody('Tamil', 'vara-veena', 'Vara Veena', 'Geetham in Mohanam', 'beginner', 50, 0, 3,
    'The first half of a geetham in Sanskrit, taught in the first year of Carnatic music. Raga Mohanam has only five notes, and all of them suit the ukulele.',
    `G3 G3 P - P - | D2 P S' - S' - | R2' S' D2 D2 P - | D2 P G3 G3 R2 - | G3 P D2 S' D2 - | D2 P G3 G3 R2 -
     G3 G3 D2 P G3 - | P G3 G3 R2 S - | G3 G3 G3 G3 R2 G3 | P G3 P - P -`),
]

export const INDIAN_SONGS = [...TRADITIONAL, ...FILM_SONGS]
