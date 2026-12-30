/** Well-known tunes that belong to everyone, whole, with chords for the band to play under them */
import type { Drill } from './exercises'
import { melody } from './notes'

/** One chord to a bar. A slash shares a bar out evenly between several. */
const song = (id: string, title: string, bpm: number, notes: string, harmony: string, about?: string, waltz = false): Drill => ({
  id, title, skill: 'tune', about: about ?? 'The whole tune, with a band. Turn off “Play it with me” to play it on your own.',
  exercise: { kind: 'tune', bpm, quick: true, notes: melody(notes), harmony: harmony.split(' '), meter: waltz ? '3/4' : '4/4', backing: waltz ? 'songWaltz' : 'song' },
})

const TWINKLE = 'C2 C2 G2 G2 | A2 A2 G4 | F2 F2 E2 E2 | D2 D2 C4'
const ODE = 'A2 A2 Bb2 c2 | c2 Bb2 A2 G2 | F2 F2 G2 A2'
const JINGLE = 'E2 E2 E4 | E2 E2 E4 | E2 G2 C3 D1 | E8 | F2 F2 F3 F1 | F2 E2 E2 E1 E1'
const AU_CLAIR = 'F2 F2 F2 G2 | A4 G4 | F2 A2 G2 G2 | F8'
const DECK = 'A3 G1 F#2 E2 | D2 E2 F#2 D2'
const DECK_2 = 'E1 F#1 G1 E1 F#3 E1 | D2 C#2 D4'
const TANNENBAUM = 'F3 F1 F6 G2 | A3 A1 A6 A2 | G2 A2 Bb4 E4'
const GREENSLEEVES = 'Bb4 c2 | d3 eb1 d2 | c4 A2 | F3 G1 A2'
const GREENSLEEVES_2 = 'f6 | f3 e1 d2 | c4 A2 | F3 G1 A2'
const GREENSLEEVES_END = 'Bb3 A1 G2 | F#3 E1 F#2 | G6 | G6'

export const BASIC_SONGS: Drill[] = [
  song('twinkle', 'Twinkle, Twinkle, Little Star', 90, `${TWINKLE} | G2 G2 F2 F2 | E2 E2 D4 | G2 G2 F2 F2 | E2 E2 D4 | ${TWINKLE}`, 'C F/C F/C G7/C C/F C/G7 C/F C/G7 C F/C F/C G7/C'),
  song('mary', 'Mary Had a Little Lamb', 90, 'E2 D2 C2 D2 | E2 E2 E4 | D2 D2 D4 | E2 G2 G4 | E2 D2 C2 D2 | E2 E2 E2 E2 | D2 D2 E2 D2 | C8', 'C C G7 C C C G7 C'),
  song('ode', 'Ode to Joy', 95, `${ODE} | A3 G1 G4 | ${ODE} | G3 F1 F4 | G2 G2 A2 F2 | G2 A1 Bb1 A2 F2 | G2 A1 Bb1 A2 G2 | F2 G2 C4 | ${ODE} | G3 F1 F4`, 'F C7 F F/C7 F C7 F C7/F C7/F C7/F C7/F F/C7 F C7 F C7/F', 'Beethoven’s great tune, whole. In F, where even its lowest note fits on the ukulele.'),
  song('frere', 'Frère Jacques', 95, 'F2 G2 A2 F2 | F2 G2 A2 F2 | A2 Bb2 c4 | A2 Bb2 c4 | c1 d1 c1 Bb1 A2 F2 | c1 d1 c1 Bb1 A2 F2 | F2 C2 F4 | F2 C2 F4', 'F F F F F F F/C7/F/F F/C7/F/F'),
  song('tab-hot-cross-buns', 'Hot Cross Buns', 70, 'E2 D2 C4 | E2 D2 C4 | C1 C1 C1 C1 D1 D1 D1 D1 | E2 D2 C4', 'C/G7/C/C C/G7/C/C C/G7 C/G7/C/C', 'Three notes make a whole song.'),
  song('tab-london-bridge', 'London Bridge', 95, 'G3 A1 G2 F2 | E2 F2 G4 | D2 E2 F4 | E2 F2 G4 | G3 A1 G2 F2 | E2 F2 G4 | D4 G4 | E2 C6', 'C C G7 C C C G7 C'),
  song('tab-au-clair', 'Au Clair de la Lune', 90, `${AU_CLAIR} | G2 G2 G2 G2 | D4 D4 | G2 F2 E2 D2 | C8 | ${AU_CLAIR}`, 'F F/C7 F/C7 F Gm Dm C C7 F F/C7 F/C7 F'),
  song('tab-happy-birthday', 'Happy Birthday', 90, '-4 C1 C1 | D2 C2 F2 | E4 C1 C1 | D2 C2 G2 | F4 C1 C1 | c2 A2 F2 | E2 D2 Bb1 Bb1 | A2 F2 G2 | F6', 'F F C7 C7 F F A# F/F/C7 F', undefined, true),
  song('tab-greensleeves', 'Greensleeves', 110, `-4 G2 | ${GREENSLEEVES} | Bb4 G2 | G3 F#1 G2 | A4 F#2 | D4 G2 | ${GREENSLEEVES} | ${GREENSLEEVES_END} | ${GREENSLEEVES_2} | Bb4 G2 | G3 F#1 G2 | A4 F#2 | D6 | ${GREENSLEEVES_2} | ${GREENSLEEVES_END}`, 'Gm Gm Gm F F Gm Gm D D Gm Gm F F Gm D Gm Gm A# A# F F Gm Gm D D A# A# F F Gm D Gm Gm', 'The verse and the chorus. The chorus climbs to fret 8 on the A string.', true),
  song('tab-jingle-bells', 'Jingle Bells', 110, `${JINGLE} | E2 D2 D2 E2 | D4 G4 | ${JINGLE} | G2 G2 F2 D2 | C8`, 'C C C C F C G7 G7 C C C C F C G7 C', 'The chorus everyone sings, with a band.'),
  song('tab-we-wish-you', 'We Wish You a Merry Christmas', 120, '-4 C2 | F2 F1 G1 F1 E1 | D2 D2 D2 | G2 G1 A1 G1 F1 | E2 C2 C2 | A2 A1 Bb1 A1 G1 | F2 D2 C1 C1 | D2 G2 E2 | F4 C2 | F2 F2 F2 | E4 E2 | F2 E2 D2 | C4 G2 | A2 G2 F2 | c2 C2 C1 C1 | D2 G2 E2 | F6', 'F F A# G7 C A Dm Gm/Gm/C7 F F C G7 C F C7 Gm/Gm/C7 F', undefined, true),
  song('tab-deck-the-halls', 'Deck the Halls', 110, `${DECK} | ${DECK_2} | ${DECK} | ${DECK_2} | E3 F#1 G2 E2 | F#3 G1 A2 E2 | F#1 G#1 A2 B1 c#1 d2 | c#2 B2 A4 | ${DECK} | B1 B1 B1 B1 A3 G1 | F#2 E2 D4`, 'D D A7/D D/A7/D/D D D A7/D D/A7/D/D A7 D D A/E7/A/A D D G/D D/A7/D/D'),
  song('tab-o-tannenbaum', 'O Tannenbaum', 120, `-4 C2 | ${TANNENBAUM} | G4 F6 c2 | c2 A2 d6 c2 | c2 Bb2 Bb6 Bb2 | Bb2 G2 c6 Bb2 | Bb2 A2 A6 C2 | ${TANNENBAUM} | G4 F8`, 'F F F F F Gm C7 C7/C7/F F F A# C7 C7 C7 C7 F F F F F F Gm C7 C7/C7/F F', undefined, true),
  song('tab-come-all-ye-faithful', 'O Come, All Ye Faithful', 100, '-6 G2 | G4 D2 G2 | A4 D4 | B2 A2 B2 c2 | B4 A2 G2 | G4 F#2 E2 | F#2 G2 A2 B2 | F#4 E3 D1 | D8 | d4 c2 B2 | c4 B4 | A2 B2 G2 A2 | F#4 D2 G2 | G2 F#2 G2 A2 | G4 D2 B2 | B2 A2 B2 c2 | B4 A2 B2 | c2 B2 A2 G2 | F#4 G2 c2 | B4 A3 G1 | G8', 'G G D G G/D Em D D/A7 D G Am/G D D G G G G/D C/G D/C G/D7 G'),
]

/** The ones that are sung at Christmas */
const CHRISTMAS = ['tab-jingle-bells', 'tab-we-wish-you', 'tab-deck-the-halls', 'tab-o-tannenbaum', 'tab-come-all-ye-faithful']
export const HOLIDAY = BASIC_SONGS.filter((s) => CHRISTMAS.includes(s.id))
export const basic = (id: string) => BASIC_SONGS.find((s) => s.id === id)!
