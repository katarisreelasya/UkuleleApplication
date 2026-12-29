/** Course 4, Chord Explorer. Names are those of the chord library, which writes Eb as D# and Bb as A#. */
import type { Course, CourseLesson, Question, Task } from './course'
import { DOWNS, listen, songTasks, strokes, strum, strumTo } from './patterns'

/** Four strums, then a bar to lift the fingers and put them back */
const form = (chord: string, label: string): Task => ({ id: 'form', kind: 'drill', name: `Form ${label}, then let go`, about: 'Four strums, then a bar to lift your fingers and put them back. Do it 5 times.', exercise: strum(60, DOWNS, chord, 'Lift'), goal: { rounds: 5 } })

type Told = Pick<CourseLesson, 'id' | 'goal' | 'about' | 'steps'> & Partial<CourseLesson> & { chord: string; label: string; quiz: Question[] }
/** A lesson about one new chord, checked with the microphone */
const newChord = ({ chord, label, ...told }: Told): CourseLesson => ({
  title: `Learn ${label}`, kind: 'New chord', minutes: 6, demo: told.id as CourseLesson['demo'], chords: [chord], check: [chord], tasks: [form(chord, label)], ...told,
})

const SHUFFLE = 'D-DUDU--'
const BLUES = 'E7 E7 E7 E7 A7 A7 E7 E7 B7 A7 E7 E7'

export const CHORD_EXPLORER: Course = {
  title: 'Chord Explorer', level: 'Intermediate to advanced', songs: 'advanced',
  about: 'Seventh chords, the blues, barre chords and trickier shapes, with a test at the end.',
  modules: [
    {
      id: 'seventh-chords', number: 1, badge: 'Seventh heaven', title: 'Seventh Chords', about: 'Three kinds of four-note chords, each with a mood of its own.',
      lessons: [
        newChord({
          id: 'c-major-7', chord: 'Cmaj7', label: 'Cmaj7', title: 'What seventh chords are, and Cmaj7', minutes: 7,
          goal: 'Know the three kinds of seventh chord, and play Cmaj7.',
          about: ['Major and minor chords are built from three notes. A seventh chord adds a fourth one, and with it more colour.', 'Cmaj7 is C major with a B on top. On the ukulele that means one finger, one fret lower than in C.'],
          table: { head: ['Kind', 'Written', 'Sound'], rows: [['Major seventh', 'maj7', 'Soft and dreamy'], ['Minor seventh', 'm7', 'Smooth and mellow'], ['Dominant seventh', '7', 'Bluesy, and wants to move on']] },
          steps: ['Place your middle finger on the second fret of the A string.', 'Leave G, C and E open.', 'Strum all four strings.', 'Compare it with C: slide between fret 2 and fret 3 and listen.'],
          tips: ['Your index finger may hold it too. Use whichever makes the next chord easier.'],
          quiz: [
            { ask: 'How many different notes are in a seventh chord?', answers: ['Two', 'Three', 'Four'], right: 2, because: 'Three as in a plain chord, and the seventh on top.' },
            { ask: 'Which kind sounds soft and dreamy?', answers: ['Major seventh', 'Dominant seventh', 'None of them'], right: 0, because: 'maj7 chords are gentle. A plain 7 sounds bluesy.' },
          ],
        }),
        newChord({
          id: 'a-minor-7', chord: 'Am7', label: 'Am7', minutes: 5,
          goal: 'Play the easiest chord there is, with a clear sound.',
          about: ['Am7 needs no fingers at all: strum the four open strings. That makes it a good place to rest your hand in the middle of a song.'],
          steps: ['Lift all your fingers off the strings.', 'Make sure that your palm does not touch the A string.', 'Strum all four strings.', 'Compare it with Am: put your middle finger on the second fret of G and take it off again.'],
          mistakes: ['Lifting your hand far from the neck. Stay close, as another chord follows.'],
          quiz: [
            { ask: 'How many fingers does Am7 need?', answers: ['None', 'One', 'Two'], right: 0, because: 'All four strings are open.' },
            { ask: 'What does the small m in Am7 stand for?', answers: ['Major', 'Minor', 'Muted'], right: 1, because: 'A minor seventh. Major is written maj.' },
          ],
        }),
        newChord({
          id: 'g-7', chord: 'G7', label: 'G7',
          goal: 'Form the G7 triangle, and hear how it leads to C.',
          about: ['G7 is a dominant seventh: tense, a little bluesy, and longing for C. Its triangle points the other way from G major.'],
          steps: ['Place your index finger on the first fret of the E string.', 'Place your middle finger on the second fret of the C string.', 'Place your ring finger on the second fret of the A string.', 'Leave G open, and strum all four strings.', 'Play C right after it. Do you hear it arrive?'],
          mistakes: ['Forming G major by habit. In G7 the index finger is on the E string.'],
          tips: ['From F, your index finger is already in the right place.'],
          quiz: [
            { ask: 'Where is your index finger in G7?', answers: ['E string, first fret', 'C string, second fret', 'A string, first fret'], right: 0, because: 'It is the tip of the triangle, nearest the nut.' },
            { ask: 'Which chord does G7 lead to?', answers: ['F', 'C', 'E7'], right: 1, because: 'G7 to C is one of the most common moves in music.' },
          ],
        }),
        {
          id: 'dreamy-seventh-chords', title: 'Song: Dreamy Seventh Chords', kind: 'Practice song', minutes: 8, demo: 'dreamy-seventh-chords',
          goal: 'Play a slow song made only of seventh chords.',
          about: ['Slow, with four beats for each chord. Am7 comes in the middle, so your hand gets a rest just before the only hard change.'],
          table: { head: ['Bar', 'Chord', 'Strumming'], rows: ['Cmaj7', 'Am7', 'G7', 'Cmaj7'].map((c, i) => [`${i + 1}`, c, '↓ ↓ ↓ ↓']) },
          chords: ['Cmaj7', 'Am7', 'G7'],
          steps: ['Count four with the band.', 'Play one bar each of Cmaj7, Am7, G7 and Cmaj7.', 'Use the open bar of Am7 to get your fingers ready for G7.', 'Go four times round.'],
          tasks: songTasks('Dreamy Seventh Chords', strumTo({ backing: 'easy' }, 70, 'D-D-D-D-', 'Cmaj7 Am7 G7 Cmaj7'), 4, 'Let every chord ring until the next one.'),
          tips: ['Brush with the soft part of your thumb for a warmer sound.'],
          quiz: [
            { ask: 'Listen. Which chord is this?', hear: strum(70, DOWNS, 'Cmaj7'), answers: ['Cmaj7', 'G7'], right: 0, because: 'Soft and settled. G7 sounds as if it wants to go on.' },
            { ask: 'When can you get ready for G7?', answers: ['During Am7', 'During Cmaj7', 'After G7 has started'], right: 0, because: 'All strings are open in Am7, so your fingers are free.' },
          ],
        },
      ],
    },
    {
      id: 'e7-and-b7', number: 2, badge: 'Tension builder', title: 'E7 and B7', about: 'Two more dominant sevenths, and a quick way between them.',
      lessons: [
        newChord({
          id: 'e-7', chord: 'E7', label: 'E7',
          goal: 'Play E7 with a ringing open E string.',
          about: ['E7 uses three fingers around an open E string. It is far easier than plain E, and often takes its place.'],
          table: { head: ['String', 'Fret'], rows: [['G', '1'], ['C', '2'], ['E', 'Open'], ['A', '2']] },
          steps: ['Place your index finger on the first fret of the G string.', 'Place your middle finger on the second fret of the C string.', 'Place your ring finger on the second fret of the A string.', 'Arch your ring finger over the E string, so it rings open.'],
          mistakes: ['The ring finger leaning on the E string.'],
          quiz: [
            { ask: 'Which string is open in E7?', answers: ['G', 'E', 'A'], right: 1, because: 'G, C and A are held. E rings open.' },
            { ask: 'The E string sounds dull. What is the likely reason?', answers: ['Your ring finger touches it', 'You strum too softly', 'It is out of tune'], right: 0, because: 'Arch the ring finger, and E can ring.' },
          ],
        }),
        newChord({
          id: 'b-7', chord: 'B7', label: 'B7', minutes: 8,
          goal: 'Hold your first full barre at the second fret.',
          about: ['In B7 one finger lies flat across the strings. That is called a barre. The middle finger adds one note above it.'],
          table: { head: ['String', 'Fret'], rows: [['G', '2'], ['C', '3'], ['E', '2'], ['A', '2']] },
          steps: ['Lay your index finger flat across all four strings at the second fret.', 'Keep it close behind the fret, and roll it slightly onto its side.', 'Add your middle finger on the third fret of the C string.', 'Put your thumb behind the neck, opposite your index finger.', 'Pluck the strings one by one, then strum.'],
          mistakes: ['Squeezing with all your strength. Get closer to the fret instead.', 'Bending the index finger, which leaves gaps.'],
          tips: ['Barres get easier within a week or two. Stop when your hand gets tired.'],
          quiz: [
            { ask: 'What is a barre?', answers: ['One finger holding several strings', 'A strumming pattern', 'A muted chord'], right: 0, because: 'One finger lies across the strings, like a bar.' },
            { ask: 'Some strings buzz. What do you try first?', answers: ['Press much harder', 'Move your index finger closer to the fret', 'Leave out the barre'], right: 1, because: 'Close to the fret you need much less strength.' },
          ],
        }),
        {
          id: 'e7-to-b7', title: 'Change between E7 and B7', kind: 'Chord changes', minutes: 7, demo: 'e7-to-b7',
          goal: 'Go from E7 to B7 and back in time.',
          about: ['From an open shape to a barre and back. Your middle finger stays on the C string and only slides from fret 2 to fret 3, so let it guide the others.'],
          chords: ['E7', 'B7'],
          steps: ['Hold E7.', 'Slide your middle finger up one fret on the C string.', 'Lay your index finger flat behind it. That is B7.', 'Go back: slide down, and let the index finger return to the G string.'],
          tasks: [
            { id: 'slow', kind: 'drill', name: 'Slowly, at 50 BPM', about: 'E7, B7, E7, B7, three times round.', exercise: strum(50, DOWNS, 'E7', 'B7', 'E7', 'B7'), goal: { rounds: 3 } },
            { id: 'faster', kind: 'drill', name: 'Quicker, at 80 BPM', about: 'Build up to this with the tempo slider. Three times round.', exercise: strum(80, DOWNS, 'E7', 'B7', 'E7', 'B7'), goal: { rounds: 3 } },
          ],
          mistakes: ['Lifting every finger. The middle one can stay on its string.'],
          tips: ['Add 5 BPM each time you get through three rounds cleanly.'],
          quiz: [
            { ask: 'Which finger guides the change?', answers: ['The middle finger, on the C string', 'The ring finger, on A', 'The thumb'], right: 0, because: 'It slides from fret 2 to fret 3 without leaving the string.' },
            { ask: 'How do you get faster?', answers: ['Start as fast as possible', 'Raise the tempo in small steps', 'Skip the barre'], right: 1, because: 'Small steps keep every change clean.' },
          ],
        },
        {
          id: 'seventh-switch', title: 'Song: Seventh Switch', kind: 'Practice song', minutes: 8, demo: 'seventh-switch',
          goal: 'Change chords without stopping your strumming hand.',
          about: ['Two chords that pull against each other. Two strums down, two up, one on every beat.'],
          table: { head: ['Bar', 'Chord', 'Strumming'], rows: ['E7', 'B7', 'E7', 'B7'].map((c, i) => [`${i + 1}`, c, '↓ ↓ ↑ ↑']) },
          chords: ['E7', 'B7'],
          steps: ['Count four with the band.', 'Strum down on 1 and 2, up on 3 and 4.', 'Change right after the last upstroke.', 'Go four times round.'],
          tasks: [...songTasks('Seventh Switch', strumTo({ backing: 'easy' }, 65, 'D-D-U-U-', 'E7 B7 E7 B7'), 4, 'Your strumming hand never stops.'), listen(strumTo({ backing: 'easy' }, 65, 'D-D-U-U-', 'E7 B7 E7 B7'), 1, 'UkeSync checks that no strum goes missing at the changes.')],
          quiz: [
            { ask: 'The barre is not ready in time. What do you do?', answers: ['Stop strumming', 'Strum anyway, and finish the shape', 'Go back to E7'], right: 1, because: 'A rough strum in time sounds better than a gap.' },
            { ask: 'How many strums does each chord get?', answers: ['Two', 'Four', 'Eight'], right: 1, because: 'Two down, two up.' },
          ],
        },
      ],
    },
    {
      id: 'blues-in-e', number: 3, badge: 'Got the blues', title: 'Blues with E7', about: 'Play a real 12-bar blues with three seventh chords.',
      lessons: [
        newChord({
          id: 'a-7', chord: 'A7', label: 'A7', title: 'What the blues is, and A7',
          goal: 'Know the three chords of a blues in E, and play A7.',
          about: ['Much of the blues is built on three dominant seventh chords. In the key of E they are E7, A7 and B7. You know two of them already.', 'A7 takes a single finger.'],
          table: { head: ['Chord', 'Its job'], rows: [['E7', 'Home'], ['A7', 'A step away, four notes up'], ['B7', 'The tension that leads back home']] },
          steps: ['Place your index finger on the first fret of the C string.', 'Leave G, E and A open.', 'Strum all four strings.', 'Play E7, then A7, then E7, and listen to the change of colour.'],
          mistakes: ['Your index finger touching the open G or E string.'],
          quiz: [
            { ask: 'Which chord is home in this blues?', answers: ['A7', 'B7', 'E7'], right: 2, because: 'It begins on E7 and comes back to it.' },
            { ask: 'Where is the one finger of A7?', answers: ['C string, first fret', 'A string, first fret', 'G string, second fret'], right: 0, because: 'One index finger on the C string.' },
          ],
        }),
        {
          id: 'twelve-bar-blues', title: 'The 12-bar blues', kind: 'Song form', minutes: 9, demo: 'twelve-bar-blues',
          goal: 'Play all twelve bars, and always know where you are.',
          about: ['A 12-bar blues is three lines of four bars. Line one stays at home. Line two goes away and comes back. Line three brings the tension, and lets it go.', 'Thousands of songs share this plan. Learn it once, and you can join in with any of them.'],
          table: { head: ['Bars', 'Chord'], rows: [['1 to 4', 'E7'], ['5 and 6', 'A7'], ['7 and 8', 'E7'], ['9', 'B7'], ['10', 'A7'], ['11 and 12', 'E7']] },
          chords: ['E7', 'A7', 'B7'],
          steps: ['Count the bars out loud: ONE two three four, TWO two three four.', 'Strum down on every beat.', 'Move to A7 in bar 5.', 'Bars 9 and 10 change every bar: B7, then A7.', 'Rest at home on E7 for the last two bars.'],
          tasks: [{ id: 'twelve', kind: 'drill', name: 'All twelve bars', about: 'Four downstrokes in each bar, two times round.', exercise: strum(70, DOWNS, ...BLUES.split(' ')), goal: { rounds: 2 } }],
          mistakes: ['Losing count in bars 1 to 4. Four bars are longer than they feel.'],
          tips: ['Think in lines of four bars, not in single bars.'],
          quiz: [
            { ask: 'Which chord comes in bar 5?', answers: ['E7', 'A7', 'B7'], right: 1, because: 'The second line starts away from home, on A7.' },
            { ask: 'How often is B7 played in the twelve bars?', answers: ['Once', 'Twice', 'Four times'], right: 0, because: 'Only in bar 9, at the moment of greatest tension.' },
          ],
        },
        {
          id: 'blues-shuffle', title: 'The blues shuffle', kind: 'Strumming pattern', minutes: 7, demo: 'blues-shuffle',
          goal: 'Strum ↓ ↓↑ ↓↑ with a swinging feel.',
          about: ['Shuffle is another word for swing: the first half of each beat is long, the second is short. LONG-short, LONG-short.', 'The pattern is down, down-up, down-up, and then a rest on beat 4, which gives you time to change chords.'],
          table: { head: ['Count', '1', '&', '2', '&', '3', '&', '4', '&'], rows: [['Hand', '↓', '•', '↓', '↑', '↓', '↑', '•', '•']] },
          chords: ['E7'],
          steps: ['Say LONG-short, LONG-short with your foot tapping.', 'Hold E7, and play down on 1.', 'Add down-up on 2 and on 3, with a late, short upstroke.', 'Let beat 4 ring.'],
          tasks: [
            { id: 'slow', kind: 'drill', name: 'Slowly on E7', about: 'At 60 BPM, 8 times round.', exercise: strumTo({ swing: true }, 60, SHUFFLE, 'E7'), goal: { rounds: 8 } },
            { id: 'change', kind: 'drill', name: 'E7 to A7', about: 'Change on beat 4. At 70 BPM, 4 times round.', exercise: strumTo({ swing: true }, 70, SHUFFLE, 'E7 E7 A7 A7'), goal: { rounds: 4 } },
            listen(strumTo({ swing: true }, 65, SHUFFLE, 'E7'), 4, 'Four bars. UkeSync listens for the long and short strums.'),
          ],
          mistakes: ['Playing both halves of the beat equally long. Then the swing is gone.'],
          tips: ['Almost everyone rushes the upstroke. Wait for it.'],
          quiz: [
            { ask: 'What does a shuffle feel like?', answers: ['Even: tick-tock', 'LONG-short, LONG-short', 'Three beats in a bar'], right: 1, because: 'The first half of the beat takes twice as long as the second.' },
            { ask: 'What is beat 4 good for here?', answers: ['An extra strong strum', 'Changing the chord', 'Speeding up'], right: 1, because: 'The strings ring on while your fingers move.' },
          ],
        },
        {
          id: 'e-blues-jam', title: 'Song: E Blues Jam', kind: 'Practice song', minutes: 11, demo: 'e-blues-jam',
          goal: 'Play the 12-bar blues three times without losing your place.',
          about: ['Everything from this module at once: three chords, twelve bars, and a shuffle.'],
          table: { head: ['Bars', 'Chords'], rows: [['1 to 4', 'E7 – E7 – E7 – E7'], ['5 to 8', 'A7 – A7 – E7 – E7'], ['9 to 12', 'B7 – A7 – E7 – E7']] },
          chords: ['E7', 'A7', 'B7'], check: ['E7', 'A7', 'B7'],
          steps: ['Count four with the band.', 'Settle into the shuffle on E7.', 'Follow the chords, one line at a time.', 'After bar 12, go straight back to bar 1.'],
          tasks: [...songTasks('E Blues Jam', strumTo({ swing: true, backing: 'swing' }, 75, SHUFFLE, BLUES), 3, 'Keep your place in the twelve bars.'), listen(strumTo({ swing: true, backing: 'swing' }, 75, SHUFFLE, BLUES), 1, 'One whole blues. UkeSync checks that the shuffle never stops.')],
          tips: ['Lost? Listen to the bass. It always plays the root of the chord.'],
          quiz: [
            { ask: 'What comes after bar 12?', answers: ['The song always ends', 'Bar 1 again', 'A new key'], right: 1, because: 'A blues goes round and round until the band decides to stop.' },
            { ask: 'Which two chords come in bars 9 and 10?', answers: ['B7, then A7', 'A7, then B7', 'E7, then A7'], right: 0, because: 'The tension is highest on B7, and falls through A7 back to E7.' },
          ],
        },
      ],
    },
    {
      id: 'cm-fm-eb', number: 4, badge: 'Midnight player', title: 'Cm, Fm and Eb', about: 'Two dark minor chords, and a warm major one between them.',
      lessons: [
        newChord({
          id: 'c-minor', chord: 'Cm', label: 'C minor (Cm)',
          goal: 'Hold three strings with one finger.',
          about: ['C minor is a small barre: one finger covers three strings at the third fret, and G rings open.'],
          table: { head: ['String', 'Fret'], rows: [['G', 'Open'], ['C', '3'], ['E', '3'], ['A', '3']] },
          steps: ['Lay your index finger flat over the C, E and A strings at the third fret.', 'Let the tip end just before the G string, so it can ring.', 'Press close behind the fret.', 'Pluck each string, then strum.'],
          mistakes: ['Covering the G string as well.'],
          tips: ['If the barre is hard today, use three fingers side by side.'],
          quiz: [
            { ask: 'Which string rings open in Cm?', answers: ['G', 'C', 'A'], right: 0, because: 'The other three are held at fret 3.' },
            { ask: 'At which fret is the barre?', answers: ['First', 'Second', 'Third'], right: 2, because: 'C, E and A are all at the third fret.' },
          ],
        }),
        newChord({
          id: 'f-minor', chord: 'Fm', label: 'F minor (Fm)', minutes: 7,
          goal: 'Stretch from the first fret to the third.',
          about: ['F minor uses three fingers, and one of them has to reach. The C string rings open in the middle, so every finger must stand up straight.'],
          table: { head: ['String', 'Fret'], rows: [['G', '1'], ['C', 'Open'], ['E', '1'], ['A', '3']] },
          steps: ['Place your index finger on the first fret of the G string.', 'Place your middle finger on the first fret of the E string.', 'Reach with your little finger to the third fret of the A string.', 'Check that the C string rings open.'],
          mistakes: ['A flat index finger that mutes the C string.'],
          tips: ['Lower your thumb behind the neck. That makes the stretch easier.'],
          quiz: [
            { ask: 'Which string must ring open in Fm?', answers: ['G', 'C', 'E'], right: 1, because: 'It lies between two held strings, so arch your fingers.' },
            { ask: 'Which finger reaches for the third fret?', answers: ['The little finger', 'The index finger', 'The middle finger'], right: 0, because: 'It has the shortest way to the A string.' },
          ],
        }),
        newChord({
          id: 'e-flat-major', chord: 'D#', label: 'E flat major (Eb)', minutes: 7, demo: 'e-flat-major',
          goal: 'Play Eb with a clear open G string.',
          about: ['Eb sounds warm and full. The flat sign means one fret lower: Eb lies just below E. It is the same note as D sharp, and the Chords tab lists it as D♯/E♭.'],
          table: { head: ['String', 'Fret'], rows: [['G', 'Open'], ['C', '3'], ['E', '3'], ['A', '1']] },
          steps: ['Place your index finger on the first fret of the A string.', 'Place your middle finger on the third fret of the C string.', 'Place your ring finger on the third fret of the E string.', 'Leave G open, and strum.'],
          mistakes: ['The ring finger touching the A string.'],
          tips: ['Some players hold G at the third fret as well. It gives the same chord, so UkeSync accepts both.'],
          quiz: [
            { ask: 'What does "flat" mean?', answers: ['One fret lower', 'One fret higher', 'A quiet note'], right: 0, because: 'Eb is one fret below E.' },
            { ask: 'Which other name does Eb have?', answers: ['F', 'D sharp', 'C sharp'], right: 1, because: 'One fret above D and one below E: the same place on the neck.' },
          ],
        }),
        {
          id: 'midnight-chords', title: 'Song: Gali Valuga', kind: 'Practice song', minutes: 9, demo: 'midnight-chords',
          goal: 'Play Cm, Fm and Eb in a row, and then a slow, dark song.',
          about: ['First the row of this module, slowly. Then the chords of Gali Valuga, from the Telugu film Agnyaathavaasi: Cm and Fm, with the Gm you know from Core Skills.'],
          table: { head: ['Part', 'Chords', 'Strumming'], rows: [['The row', 'Cm, Fm, Eb, Cm', '↓ • ↓ •'], ['The song', 'Cm, Cm, Fm, Gm', '↓ ↓ ↑ ↑']] },
          chords: ['Cm', 'Fm', 'D#', 'Gm'],
          steps: ['Play the row slowly: Cm, Fm, Eb, Cm.', 'From Eb to Cm the two notes at fret 3 stay. Only the A string changes.', 'Then the song: two bars of Cm, one of Fm and one of Gm, with two strums down and two up.', 'Go four times round.'],
          tasks: [
            { id: 'row', kind: 'drill', name: 'The row, slowly', about: 'Two strums in a bar at 55 BPM, three times round.', song: true, exercise: strumTo({ backing: 'strings' }, 55, 'D---D---', 'Cm Fm D# Cm'), goal: { rounds: 3 } },
            ...songTasks('Gali Valuga', strumTo({ backing: 'easy' }, 65, 'D-D-U-U-', 'Cm Cm Fm Gm'), 4, 'Let the dark chords ring.'),
          ],
          quiz: [
            { ask: 'What stays the same from Eb to Cm?', answers: ['The notes on the C and E strings', 'The note on the A string', 'Nothing'], right: 0, because: 'Both are held at fret 3. Only the A string moves.' },
            { ask: 'Listen. Major or minor?', hear: strum(65, DOWNS, 'Cm'), answers: ['Major', 'Minor'], right: 1, because: 'C minor: dark and serious.' },
          ],
        },
      ],
    },
    {
      id: 'fsharp-b-e', number: 5, badge: 'Pop star', title: 'F#m, B and E', about: 'Three chords that turn up in countless pop and rock songs.',
      lessons: [
        newChord({
          id: 'f-sharp-minor', chord: 'F#m', label: 'F sharp minor (F#m)',
          goal: 'Add one finger to A, and get F#m.',
          about: ['If you can play A, you are nearly there: keep it, and add your ring finger. The sharp sign means one fret higher.'],
          table: { head: ['String', 'Fret'], rows: [['G', '2'], ['C', '1'], ['E', '2'], ['A', 'Open']] },
          steps: ['Place your index finger on the first fret of the C string.', 'Place your middle finger on the second fret of the G string.', 'Add your ring finger on the second fret of the E string.', 'Leave A open, and strum.'],
          mistakes: ['The ring finger leaning on the A string.'],
          quiz: [
            { ask: 'Which chord hides inside F#m?', answers: ['C', 'A', 'G7'], right: 1, because: 'Take away the ring finger, and you have A major.' },
            { ask: 'What does "sharp" mean?', answers: ['One fret higher', 'One fret lower', 'Louder'], right: 0, because: 'F sharp is one fret above F.' },
          ],
        }),
        newChord({
          id: 'b-major', chord: 'B', label: 'B major', minutes: 8,
          goal: 'Combine a small barre with two more fingers.',
          about: ['B major builds on what you learned in B7. Your index finger covers two strings at the second fret, and two fingers climb above it like stairs.'],
          table: { head: ['String', 'Fret'], rows: [['G', '4'], ['C', '3'], ['E', '2'], ['A', '2']] },
          steps: ['Lay your index finger over the E and A strings at the second fret.', 'Place your middle finger on the third fret of the C string.', 'Place your ring finger on the fourth fret of the G string.', 'Turn your wrist forward a little, so the fingers can stand up.'],
          mistakes: ['Pressing the barre with your fingertip instead of its flat side.'],
          tips: ['Form it in the air first, then set all fingers down together.'],
          quiz: [
            { ask: 'Which strings does the index finger cover?', answers: ['G and C', 'E and A', 'All four'], right: 1, because: 'A small barre at the second fret of E and A.' },
            { ask: 'Which finger is highest up the neck?', answers: ['The ring finger, at fret 4', 'The index finger, at fret 4', 'The middle finger, at fret 2'], right: 0, because: 'The fingers climb: 2, 3, 4.' },
          ],
        }),
        newChord({
          id: 'e-major', chord: 'E', label: 'E major', minutes: 8,
          goal: 'Play the chord that every ukulele player fears, the friendly way.',
          about: ['E major has a reputation for being hard. This shape leaves the E string open, and needs no barre, only a good stretch.', 'The Chords tab shows another way: three strings at fret 4 and A at fret 2. Both have the same notes, so use the one that suits your hand.'],
          table: { head: ['String', 'Fret'], rows: [['G', '1'], ['C', '4'], ['E', 'Open'], ['A', '2']] },
          steps: ['Place your index finger on the first fret of the G string.', 'Place your middle finger on the second fret of the A string.', 'Reach with your little finger to the fourth fret of the C string.', 'Keep your fingers high, so the open E string can ring.'],
          mistakes: ['The little finger falling onto the E string.', 'Giving up on day one. This one takes a week.'],
          tips: ['In a hurry? E7 often works in its place.'],
          quiz: [
            { ask: 'Which string rings open in this E?', answers: ['The E string', 'The G string', 'The A string'], right: 0, because: 'G, C and A are held.' },
            { ask: 'Which easier chord can often stand in for E?', answers: ['Em', 'E7', 'F'], right: 1, because: 'E7 has the same notes, plus one.' },
          ],
        }),
        {
          id: 'fsharp-b-e-changes', title: 'Change between F#m, B and E', kind: 'Chord changes', minutes: 7, demo: 'fsharp-b-e-changes',
          goal: 'Get through the row at 50 BPM without stopping.',
          about: ['Three demanding shapes in a row. Go slowly, and look ahead: while one chord rings, think of the next.'],
          chords: ['F#m', 'B', 'E'],
          steps: ['Play one bar of F#m, and lift your fingers during beat 4.', 'Set down the small barre of B first, then the other two.', 'From B to E, let the middle finger lead to the A string.', 'Go back to B, and start again.'],
          tasks: [
            { id: 'two', kind: 'drill', name: 'Two strums in a bar', about: 'On beats 1 and 3 only, so you have time. Three times round.', exercise: strum(50, strokes('D---D---'), 'F#m', 'B', 'E', 'B'), goal: { rounds: 3 } },
            { id: 'four', kind: 'drill', name: 'Four strums in a bar', about: 'At 50 BPM, three times round.', exercise: strum(50, DOWNS, 'F#m', 'B', 'E', 'B'), goal: { rounds: 3 } },
          ],
          mistakes: ['Waiting until beat 1 before you move.'],
          tips: ['Practise the hardest pair alone for a minute. For most people that is B to E.'],
          quiz: [
            { ask: 'When should your fingers start to move?', answers: ['On beat 4', 'On the next beat 1', 'On beat 2'], right: 0, because: 'Then the new chord is ready for beat 1.' },
            { ask: 'One change keeps failing. What do you do?', answers: ['Play the whole song faster', 'Practise just that pair', 'Leave the chord out'], right: 1, because: 'A minute on the hard spot does more than ten on the whole song.' },
          ],
        },
        {
          id: 'pop-chord-journey', title: 'Song: Pop Chord Journey', kind: 'Practice song', minutes: 9, demo: 'pop-chord-journey',
          goal: 'Play the row with the island strum.',
          about: ['New chords under a strum you know well. Your strumming hand can run by itself, so all your attention is free for the changes.'],
          table: { head: ['Bar', 'Chord', 'Strumming'], rows: ['F#m', 'B', 'E', 'B'].map((c, i) => [`${i + 1}`, c, '↓ ↓↑ ↑↓↑']) },
          chords: ['F#m', 'B', 'E'],
          steps: ['Count four with the band.', 'Play one bar each of F#m, B, E and B.', 'Keep the island strum going through the changes.', 'Go four times round.'],
          tasks: [...songTasks('Pop Chord Journey', strumTo({ backing: 'island' }, 75, 'D-DU-UDU', 'F#m B E B'), 4, 'Never stop the strum, even if a chord is late.'), listen(strumTo({ backing: 'island' }, 75, 'D-DU-UDU', 'F#m B E B'), 1, 'Once through. UkeSync checks that the strum keeps going.')],
          tips: ['Start at 60 BPM. Nobody will know.'],
          quiz: [
            { ask: 'Which strum does this song use?', answers: ['The shuffle', 'The island strum', 'Four downstrokes'], right: 1, because: 'Down, down-up, up-down-up.' },
            { ask: 'A chord is not ready on beat 1. What matters most?', answers: ['The strum goes on', 'The chord is perfect', 'You start again'], right: 0, because: 'The rhythm carries the song.' },
          ],
        },
      ],
    },
    {
      id: 'bm-and-bb', number: 6, badge: 'Barre none', title: 'B Minor and B Flat', about: 'Two barre chords one step apart.',
      lessons: [
        newChord({
          id: 'b-minor', chord: 'Bm', label: 'B minor (Bm)', minutes: 7,
          goal: 'Hold a barre and one more finger.',
          about: ['Your index finger covers three strings at the second fret, and your ring finger goes to the fourth fret of G. It is B major with one finger less.'],
          table: { head: ['String', 'Fret'], rows: [['G', '4'], ['C', '2'], ['E', '2'], ['A', '2']] },
          steps: ['Lay your index finger flat across the strings at the second fret.', 'Check that C, E and A ring.', 'Add your ring finger on the fourth fret of the G string.', 'Strum all four strings.'],
          mistakes: ['The barre lifting when the ring finger comes down.'],
          quiz: [
            { ask: 'At which fret is the barre in Bm?', answers: ['First', 'Second', 'Fourth'], right: 1, because: 'C, E and A are at the second fret.' },
            { ask: 'What is the difference to B major?', answers: ['The middle finger is not needed', 'It is played one fret higher', 'There is no barre'], right: 0, because: 'B major has the C string at fret 3. In Bm the barre holds it at fret 2.' },
          ],
        }),
        newChord({
          id: 'b-flat-major', chord: 'A#', label: 'B flat major (Bb)', minutes: 8, demo: 'b-flat-major',
          goal: 'Play Bb with all four strings ringing.',
          about: ['Bb is the B shape, moved down one fret. Near the nut the strings are stiffer, so it needs a little more care. The Chords tab lists it as A♯/B♭.'],
          table: { head: ['String', 'Fret'], rows: [['G', '3'], ['C', '2'], ['E', '1'], ['A', '1']] },
          steps: ['Lay your index finger over the E and A strings at the first fret.', 'Place your middle finger on the second fret of the C string.', 'Place your ring finger on the third fret of the G string.', 'Pull back gently with your arm, rather than squeezing with your thumb.'],
          mistakes: ['Squeezing until it hurts.'],
          tips: ['Form B first, then slide everything down one fret.'],
          quiz: [
            { ask: 'How do you get from B to Bb?', answers: ['Move the whole shape down one fret', 'Move it up one fret', 'Take off the barre'], right: 0, because: 'Flat means one fret lower.' },
            { ask: 'Where does the strength for a barre come from?', answers: ['Only your thumb', 'A gentle pull of your arm', 'Your shoulders'], right: 1, because: 'Your arm is much stronger than your thumb.' },
          ],
        }),
        {
          id: 'bm-to-bb', title: 'Change between Bm and Bb', kind: 'Chord changes', minutes: 6, demo: 'bm-to-bb',
          goal: 'Move between two barres without muted strings.',
          about: ['Both chords use the same two or three fingers, one fret apart. Loosen your grip, slide, and press again.'],
          chords: ['Bm', 'A#'],
          steps: ['Hold Bm, and strum once.', 'Relax your hand without leaving the strings.', 'Slide down one fret, and add your middle finger on the C string. That is Bb.', 'Pluck each string to check it.', 'Go back the same way.'],
          tasks: [
            { id: 'slow', kind: 'drill', name: 'Slowly, at 50 BPM', about: 'Two strums in a bar, three times round.', exercise: strum(50, strokes('D---D---'), 'Bm', 'A#', 'Bm', 'A#'), goal: { rounds: 3 } },
            { id: 'faster', kind: 'drill', name: 'At the speed of the song', about: 'Four strums in a bar at 65 BPM, three times round.', exercise: strum(65, DOWNS, 'Bm', 'A#', 'Bm', 'A#'), goal: { rounds: 3 } },
          ],
          mistakes: ['Pressing while you slide.', 'Rolling the barre too far, so that the E string goes quiet.'],
          tips: ['Shake out your hand between rounds.'],
          quiz: [
            { ask: 'What do you do before you slide?', answers: ['Press harder', 'Relax your grip', 'Lift your thumb off'], right: 1, because: 'Relax, slide, press. That saves strength and sounds smoother.' },
            { ask: 'Which finger is added for Bb?', answers: ['The middle finger, on the C string', 'The little finger, on G', 'None'], right: 0, because: 'In Bb the C string is held at fret 2 by the middle finger.' },
          ],
        },
        {
          id: 'chord-challenge', title: 'Song: Vaseegara', kind: 'Practice song', minutes: 9, demo: 'chord-challenge',
          goal: 'Play four of the hardest chords in a row, and then a song.',
          about: ['The toughest practice of the course. First four hard chords in a row, then the chords that open Vaseegara, from the Tamil film Minnale.'],
          table: { head: ['Part', 'Chords', 'Strumming'], rows: [['The row', 'Bm, Bb, F#m, E', '↓ • ↓ •'], ['The song', 'Bm, F#m, G, A', '↓ ↓↑ ↑↓↑']] },
          chords: ['Bm', 'A#', 'F#m', 'E', 'G', 'A'], check: ['Bm', 'A#', 'F#m', 'E'],
          steps: ['Start with the row. Slide from Bm to Bb.', 'Use the open A string of F#m as a short rest for your hand.', 'Stretch for E, and slide back up to Bm.', 'Then play the song: Bm, F#m, G and A, with the island strum.'],
          tasks: [
            { id: 'row', kind: 'drill', name: 'The row, slowly', about: 'Two strums in a bar at 55 BPM, three times round.', song: true, exercise: strumTo({ backing: 'strings' }, 55, 'D---D---', 'Bm A# F#m E'), goal: { rounds: 3 } },
            ...songTasks('Vaseegara', strumTo({ backing: 'easy' }, 65, 'D-DU-UDU', 'Bm F#m G A'), 4, 'Keep going, whatever happens.'), listen(strumTo({ backing: 'easy' }, 65, 'D-DU-UDU', 'Bm F#m G A'), 1, 'Once through the four chords.'),
          ],
          tips: ['When you can play this, no song at the campfire will scare you.'],
          quiz: [
            { ask: 'Which chord gives your hand a rest from barres?', answers: ['Bm', 'Bb', 'F#m'], right: 2, because: 'It has no barre, and the A string is open.' },
            { ask: 'What is the strumming in the song?', answers: ['Down, down-up, up-down-up', 'Four downstrokes', 'Triplets'], right: 0, because: 'The island strum once more.' },
          ],
        },
      ],
    },
    {
      id: 'chord-master', number: 7, badge: 'Chord Explorer', title: 'Chord Master Test', about: 'Show what you know: 100 marks in five parts.',
      lessons: [
        {
          id: 'chord-master-test', title: 'The Chord Master Test', kind: 'Final test', minutes: 25, demo: 'chord-master-test',
          goal: 'Score 75 of 100, and earn the Chord Explorer badge.',
          about: ['The test covers the 13 chords of this course. Take the five parts in any order, and rest your hand in between.', 'Three parts need your ukulele and a quiet room. If one goes badly, take it again: your better score counts.'],
          table: { head: ['Part', 'Marks'], rows: [['Name the chord', '20'], ['Place your fingers', '25'], ['Play the chord', '25'], ['Change chords', '15'], ['Final performance', '15']] },
          chords: ['Cmaj7', 'Am7', 'G7', 'E7', 'B7', 'Cm', 'Fm', 'D#', 'F#m', 'B', 'E', 'Bm', 'A#'],
          steps: ['Tune your ukulele first.', 'Begin with the parts on the screen, to refresh your memory.', 'Then play for the microphone.', 'You pass with 75 marks.'],
          tasks: [{ id: 'test', kind: 'test', name: 'Chord Master Test', about: 'Five parts, 100 marks. You need 75.' }],
          tips: ['In the final performance, a missed chord costs you about one mark. Skip it, and catch the next one.'],
          quiz: [],
        },
      ],
    },
  ],
}
