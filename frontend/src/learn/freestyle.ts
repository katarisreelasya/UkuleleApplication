/** Course 6, Freestyle Ukulele */
import type { Course } from './course'
import { DOWNS, jam, listen, strum, strumTo } from './patterns'

const [C, E, A] = [1, 2, 3]
type Notes = ([number, number] | null)[]
const tune = (bpm: number, notes: Notes) => ({ kind: 'tune' as const, bpm, notes })
const blues = (bpm: number, notes: Notes) => ({ ...tune(bpm, notes), scale: 'c-blues' as const })

const UP: Notes = [[C, 0], [C, 2], [E, 0], [E, 1], [E, 3], [A, 0], [A, 2], [A, 3]]
const FIRST: Notes = [[C, 0], [E, 0], [E, 3], [E, 0], [C, 0], null, null, null]
const LONGER: Notes = [[C, 0], [E, 0], [E, 3], [A, 0], [E, 3], [E, 0], [C, 0], null]
const BLUES_UP: Notes = [[C, 0], [C, 3], [C, 5], [C, 6], [C, 7], [E, 6], [E, 8], null]
const BLUES_DOWN: Notes = [[E, 8], [E, 6], [C, 7], [C, 6], [C, 5], [C, 3], [C, 0], null]

export const FREESTYLE: Course = {
  title: 'Freestyle Ukulele', level: 'Creative', songs: 'intermediate',
  about: 'Make up your own melodies, jam along with a band, and play a blues solo.',
  modules: [
    {
      id: 'improvisation', number: 1, badge: 'Free spirit', title: 'Improvisation 101', about: 'From a handful of notes to a melody of your own.',
      lessons: [
        {
          id: 'c-major-scale', title: 'The notes you can play with', kind: 'Music theory', minutes: 8, demo: 'c-major-scale',
          goal: 'Play the C major scale up and down.',
          about: ['Improvising means making music up as you go. Think of it as talking: you know the words, and choose them in the moment. Notes are your words.', 'Music has seven basic notes: C, D, E, F, G, A and B. Then C comes again, higher. That distance is an octave. All seven together, starting from C, are the C major scale, and they sound good with each other.'],
          table: { head: ['Note', 'C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], rows: [['String', 'C', 'C', 'E', 'E', 'E', 'A', 'A', 'A'], ['Fret', '0', '2', '0', '1', '3', '0', '2', '3']] },
          steps: ['Play the open C string.', 'Go on with fret 2 of the C string: D.', 'E, F and G are on the E string: open, 1 and 3.', 'A, B and C are on the A string: open, 2 and 3.', 'Come back down the same way.'],
          tasks: [
            { id: 'up', kind: 'drill', name: 'Up the scale', about: 'From C to the next C, one note on each beat. 5 times round.', exercise: tune(60, UP), goal: { rounds: 5 } },
            { id: 'down', kind: 'drill', name: 'Down the scale', about: 'The same notes, from the top. 5 times round.', exercise: tune(60, [...UP].reverse()), goal: { rounds: 5 } },
            listen(tune(60, UP), 2, 'The scale going up, twice. UkeSync checks every note.'),
          ],
          mistakes: ['Lifting your fingers too high between notes.'],
          tips: ['Use the finger with the same number as the fret: index for 1, middle for 2, ring for 3.'],
          quiz: [
            { ask: 'What is an octave?', answers: ['The distance from a note to the same note higher up', 'A chord with eight notes', 'A kind of strum'], right: 0, because: 'From C to the next C, for example.' },
            { ask: 'What does improvising mean?', answers: ['Playing from sheet music', 'Making music up as you play', 'Playing very fast'], right: 1, because: 'You choose the notes in the moment.' },
          ],
        },
        {
          id: 'first-melody', title: 'Your first melodies', kind: 'Melody', minutes: 8, demo: 'first-melody',
          goal: 'Play two short melodies, then change them.',
          about: ['Start with three notes that always fit C: C, E and G. They are the notes of the chord itself, so nothing can go wrong.', 'Then change the order, or add an A. Small changes to something you know: that is how most improvising works.'],
          steps: ['Play C, E, G, E, C.', 'Play it again with one note in another place.', 'Try the longer one: C, E, G, A, G, E, C.', 'Finish on C. It sounds like the end of a sentence.'],
          tasks: [
            { id: 'first', kind: 'drill', name: 'C – E – G – E – C', about: 'Let the last note ring. 4 times round.', exercise: tune(70, FIRST), goal: { rounds: 4 } },
            { id: 'longer', kind: 'drill', name: 'C – E – G – A – G – E – C', about: 'One more note at the top. 4 times round.', exercise: tune(70, LONGER), goal: { rounds: 4 } },
            listen(tune(70, LONGER), 2, 'The longer melody, twice.'),
          ],
          tips: ['Sing what you play. Then try to play what you sing.'],
          quiz: [
            { ask: 'Which three notes always fit a C chord?', answers: ['C, E and G', 'D, F and A', 'B, D and F'], right: 0, because: 'They are the notes that the chord is made of.' },
            { ask: 'Which note sounds like the end?', answers: ['B', 'D', 'C'], right: 2, because: 'C is home in C major.' },
          ],
        },
        {
          id: 'own-melody', title: 'Make a melody of your own', kind: 'Improvising', minutes: 9, demo: 'own-melody',
          goal: 'Make up a melody that lasts ten seconds.',
          about: ['There is no wrong melody here. A good way to begin is to keep it small: three notes, and one idea that you repeat.', 'Repeating is not cheating. It is what makes listeners feel that they know your tune.'],
          steps: ['Choose any three notes of the scale.', 'Play them in different orders until something catches your ear.', 'Repeat that bit.', 'Add one new note.', 'End on C.'],
          tasks: [
            { id: 'explore', kind: 'drill', name: 'Explore with the band', about: 'Try things out for a minute while the band plays C and G.', exercise: jam('c-major', 70, 'C G', { backing: 'easy' }), goal: { seconds: 60 } },
            listen(jam('c-major', 70, 'C G C', { backing: 'easy' }), 1, 'Ten seconds of your own. UkeSync does not judge the tune, only whether the notes fit, ring and keep going.', 'Your 10-second melody'),
          ],
          mistakes: ['Playing without a break. Silence is part of music too.'],
          tips: ['Leave a gap after a good idea, and then answer it.'],
          quiz: [
            { ask: 'You found a bit that sounds good. What now?', answers: ['Repeat it', 'Forget it', 'Play it faster and faster'], right: 0, because: 'Repeating turns a few notes into a tune.' },
            { ask: 'Can a melody made of three notes be good?', answers: ['No, you need all seven', 'Yes'], right: 1, because: 'Many famous tunes start with just three.' },
          ],
        },
        {
          id: 'melody-maker', title: 'Song: Melody Maker', kind: 'Practice song', minutes: 8, demo: 'melody-maker',
          goal: 'Improvise for a whole minute over a backing track.',
          about: ['The band plays C and G, one bar each, for about a minute. You are the singer.'],
          table: { head: ['Chord', 'Notes that fit best'], rows: [['C', 'C, E, G'], ['G', 'G, B, D']] },
          chords: ['C', 'G'],
          steps: ['Listen to one round first.', 'Play one long note in each bar.', 'Then add more, on the beat.', 'Play your 10-second melody again, and change it a little each time.'],
          tasks: [
            { id: 'song', kind: 'drill', song: true, name: 'Melody Maker', about: 'About a minute with the band. Any note of the scale is welcome.', exercise: jam('c-major', 70, 'C G', { backing: 'easy' }), goal: { rounds: 9 } },
            { id: 'challenge', kind: 'drill', song: true, name: 'Final challenge', about: 'Once more, but start and end every line on C, E or G.', exercise: jam('c-major', 70, 'C G C G', { backing: 'easy' }), goal: { rounds: 4 } },
            listen(jam('c-major', 70, 'C G C G', { backing: 'easy' }), 1, 'Nearly 14 seconds for UkeSync. You can hear your first and latest takes afterwards.'),
          ],
          tips: ['When you do not know what to play, repeat your last three notes.'],
          quiz: [
            { ask: 'Which notes fit best while the band plays G?', answers: ['G, B and D', 'C, E and G', 'F, A and C'], right: 0, because: 'Those are the notes of the G chord.' },
            { ask: 'What helps when you run out of ideas?', answers: ['Stopping', 'Repeating your last notes', 'Playing louder'], right: 1, because: 'It buys time, and it sounds intended.' },
          ],
        },
      ],
    },
    {
      id: 'jamming-in-c', number: 2, badge: 'Jam session', title: 'Jamming in C', about: 'Play chords and melodies along with a band.',
      lessons: [
        {
          id: 'jam-chords', title: 'Jam along with chords', kind: 'Jamming', minutes: 8, demo: 'jam-chords',
          goal: 'Hold down the chords of a jam in C.',
          about: ['Jamming is playing with others without a fixed plan. Someone keeps the chords going, and others add to it. Often that someone is you.', 'C, F and G are the three main chords in the key of C. Their notes all come from the C major scale, which is why its melodies fit on top.'],
          table: { head: ['Chord', 'Beats'], rows: [['C', '4'], ['F', '4'], ['G', '4'], ['C', '4']] },
          chords: ['C', 'F', 'G'], check: ['C', 'F', 'G'],
          steps: ['Play C, F, G and C with four downstrokes each.', 'When it runs by itself, switch to the island strum.', 'Listen to the bass and drums while you play.', 'Try a round softly, and a round with accents.'],
          tasks: [
            { id: 'downs', kind: 'drill', name: 'Four downstrokes', about: 'C, F, G, C, three times round.', exercise: strum(70, DOWNS, 'C', 'F', 'G', 'C'), goal: { rounds: 3 } },
            { id: 'island', kind: 'drill', name: 'With the island strum', about: 'The same chords with the band, 4 times round.', exercise: strumTo({ backing: 'island' }, 75, 'D-DU-UDU', 'C F G C'), goal: { rounds: 4 } },
            listen(strumTo({ backing: 'island' }, 75, 'D-DU-UDU', 'C F G C'), 1, 'Once through with the island strum.'),
          ],
          tips: ['In a jam, simple and steady is what everyone loves to play with.'],
          quiz: [
            { ask: 'What does jamming mean?', answers: ['Playing with others without a fixed plan', 'Playing a song exactly as written', 'Practising alone'], right: 0, because: 'You listen, and react to each other.' },
            { ask: 'Which are the three main chords in C?', answers: ['C, Am and Em', 'C, F and G', 'C, D and E'], right: 1, because: 'Most songs in C use these three.' },
          ],
        },
        {
          id: 'melody-over-chords', title: 'Add melodies to your chords', kind: 'Improvising', minutes: 8, demo: 'melody-over-chords',
          goal: 'Answer the chords with short melodies.',
          about: ['Now you switch roles in the middle of a song: a bar of chords, then a bar of melody, like asking a question and answering it.', 'As a chord changes, aim for one of its notes on beat 1. In between, anything from the scale will do.'],
          table: { head: ['While you hear', 'Aim for'], rows: [['C', 'C, E or G'], ['F', 'F, A or C'], ['G', 'G, B or D']] },
          chords: ['C', 'F', 'G'],
          steps: ['Strum the C chord, and let it ring.', 'Play three or four notes of the scale.', 'Strum F, and answer with another few notes.', 'Finish the last line on C.'],
          tasks: [
            { id: 'over', kind: 'drill', name: 'Melody over C, F and G', about: 'The band plays the chords. Play for a minute.', exercise: jam('c-major', 70, 'C F G C', { backing: 'easy' }), goal: { seconds: 60 } },
            listen(jam('c-major', 70, 'C F G C', { backing: 'easy' }), 1, 'One round of melody, about 14 seconds. Single notes only this time, no strums.'),
          ],
          mistakes: ['Trying to fill every beat.'],
          tips: ['The chord shapes help you find good notes: every string of the shape is one of them.'],
          quiz: [
            { ask: 'Which note is a good target when F begins?', answers: ['B', 'A', 'D'], right: 1, because: 'F, A and C are the notes of an F chord.' },
            { ask: 'Where do you find notes that fit a chord?', answers: ['In the shape of the chord itself', 'Only above fret 7', 'On the G string only'], right: 0, because: 'Pick any string of the shape, and it fits.' },
          ],
        },
        {
          id: 'jam-in-c', title: 'Song: Jam in C', kind: 'Practice song', minutes: 12, demo: 'jam-in-c',
          goal: 'Jam for a minute and a half, with chords and melodies.',
          about: ['One backing track at three speeds. Strum for a round, play a melody for a round, or mix them as you please.'],
          table: { head: ['Version', 'Tempo'], rows: [['Slow', '60 BPM'], ['Medium', '80 BPM'], ['Fast', '100 BPM']] },
          chords: ['C', 'F', 'G'],
          steps: ['Begin with the slow version, and strum the chords.', 'In the second round, change to single notes.', 'Move on to medium when slow feels comfortable.', 'Try fast for fun.'],
          tasks: [
            { id: 'slow', kind: 'drill', song: true, name: 'Slow, 60 BPM', about: 'About a minute and a half. Chords first, then melodies.', exercise: jam('c-major', 60, 'C F G C', { backing: 'jam' }), goal: { rounds: 6 } },
            { id: 'medium', kind: 'drill', song: true, name: 'Medium, 80 BPM', about: 'About a minute and a half.', exercise: jam('c-major', 80, 'C F G C', { backing: 'jam' }), goal: { rounds: 8 } },
            { id: 'fast', kind: 'drill', song: true, name: 'Fast, 100 BPM', about: 'About a minute and a half. Fewer notes sound better here.', exercise: jam('c-major', 100, 'C F G C', { backing: 'jam' }), goal: { rounds: 9 } },
            listen(jam('c-major', 80, 'C F G C', { backing: 'jam' }), 2, 'A solo of 24 seconds, with single notes.'),
          ],
          tips: ['Play less than you think you should. Then listen to how full it already sounds.'],
          quiz: [
            { ask: 'What suits a fast jam?', answers: ['Fewer, simpler notes', 'As many notes as possible', 'No rhythm at all'], right: 0, because: 'Simple ideas stay clear at speed.' },
            { ask: 'Which scale fits over C, F and G?', answers: ['The C major scale', 'The E blues scale', 'None'], right: 0, because: 'All three chords are built from its notes.' },
          ],
        },
      ],
    },
    {
      id: 'c-blues-scale', number: 3, badge: 'Blues soul', title: 'The C Blues Scale', about: 'Six notes that make anything sound like the blues.',
      lessons: [
        {
          id: 'blues-scale', title: 'The blues scale', kind: 'Music theory', minutes: 8, demo: 'blues-scale',
          goal: 'Find the six notes of the C blues scale on your ukulele.',
          about: ['The blues scale has only six notes: C, Eb, F, Gb, G and Bb. They sound rough, sad and cool at the same time, and you hear them in blues, rock and jazz.', 'The secret is Gb, the blue note. It rubs against the notes on either side, so it creates tension. Pass through it, and land on F or G.'],
          table: { head: ['Note', 'String', 'Fret', 'Called'], rows: [['C', 'C', '0', 'Root'], ['Eb', 'C', '3', 'Minor third'], ['F', 'C', '5', 'Fourth'], ['Gb', 'C', '6', 'Blue note'], ['G', 'C', '7', 'Fifth'], ['Bb', 'E', '6', 'Minor seventh'], ['C', 'E', '8', 'Octave']] },
          steps: ['Play the open C string, then fret 3.', 'Move your hand up: index on fret 5, middle on 6, ring on 7.', 'Go over to the E string for fret 6 and fret 8.', 'You can also play G on fret 3 of the E string.'],
          tasks: [{ id: 'up', kind: 'drill', name: 'Up the scale, slowly', about: 'One note on each beat, 5 times round.', exercise: blues(50, BLUES_UP), goal: { rounds: 5 } }],
          mistakes: ['Staying on the blue note. It wants to move on.'],
          tips: ['Frets 5, 6 and 7 are three neighbours. Give each its own finger.'],
          quiz: [
            { ask: 'Which one is the blue note?', answers: ['G', 'Gb', 'C'], right: 1, because: 'Gb lies between F and G, and rubs against both.' },
            { ask: 'How many different notes are in the blues scale?', answers: ['Six', 'Seven', 'Eight'], right: 0, because: 'C, Eb, F, Gb, G and Bb.' },
          ],
        },
        {
          id: 'blues-scale-practice', title: 'Up and down the blues scale', kind: 'Melody', minutes: 8, demo: 'blues-scale-practice',
          goal: 'Play the scale both ways without looking at the notes.',
          about: ['Up and back down, five times. Do it until your fingers know the way, because soon your ears will need all the attention.'],
          steps: ['Play C, Eb, F, Gb, G, Bb, C.', 'Let the top note ring for a beat.', 'Come down: C, Bb, G, Gb, F, Eb, C.', 'Keep the same speed both ways.'],
          tasks: [
            { id: 'both', kind: 'drill', name: 'Up and down', about: 'The whole way, 5 times round.', exercise: blues(60, [...BLUES_UP, ...BLUES_DOWN]), goal: { rounds: 5 } },
            listen(blues(60, [...BLUES_UP, ...BLUES_DOWN]), 1, 'Once up and once down. UkeSync checks every note.'),
          ],
          tips: ['Slide from fret 3 to fret 5 instead of lifting. It sounds bluesy, too.'],
          quiz: [
            { ask: 'Which note comes after G on the way up?', answers: ['Bb', 'Gb', 'A'], right: 0, because: 'There is no A in this scale.' },
            { ask: 'Listen. Is it going up or down?', hear: blues(80, BLUES_DOWN), answers: ['Up', 'Down'], right: 1, because: 'It starts at the high C, and falls.' },
          ],
        },
        {
          id: 'c7-f7-solo', title: 'C7, F7 and your first solo', kind: 'Improvising', minutes: 11, demo: 'c7-f7-solo',
          goal: 'Play the chords of a blues in C, then solo over them.',
          about: ['A blues in C uses C7, F7 and G7. C7 takes one finger. F7 is F with two more notes held down, so it needs all four fingers.', 'Over all three chords you can play the same blues scale. That is the beauty of it.'],
          table: { head: ['Chord', 'G', 'C', 'E', 'A'], rows: [['C7', '0', '0', '0', '1'], ['F7', '2', '3', '1', '3'], ['G7', '0', '2', '1', '2']] },
          chords: ['C7', 'F7', 'G7'], check: ['C7', 'F7', 'G7'],
          steps: ['Place your index finger on the first fret of the A string: C7.', 'For F7, start from F, then add your ring finger on C and your little finger on A, both at fret 3.', 'Play C7, F7, G7, C7.', 'Then let the band play the chords, and answer with the blues scale.'],
          tasks: [
            { id: 'chords', kind: 'drill', name: 'The chords', about: 'C7, F7, G7, C7 at 60 BPM, three times round.', exercise: strum(60, DOWNS, 'C7', 'F7', 'G7', 'C7'), goal: { rounds: 3 } },
            { id: 'solo', kind: 'drill', name: 'Your first solo', about: 'The band plays the chords. Improvise for a minute.', exercise: jam('c-blues', 70, 'C7 F7 G7 C7', { backing: 'swing', swing: true }), goal: { seconds: 60 } },
          ],
          mistakes: ['Playing the scale up and down only. Pick a few notes, and make a phrase.'],
          tips: ['Start with just C, Eb and F. Three notes are enough for a blues.'],
          quiz: [
            { ask: 'Which scale fits over C7, F7 and G7?', answers: ['The C blues scale', 'A different one for each', 'The E major scale'], right: 0, because: 'One scale for the whole blues.' },
            { ask: 'Which chord needs only one finger?', answers: ['F7', 'G7', 'C7'], right: 2, because: 'One finger on the first fret of the A string.' },
          ],
        },
        {
          id: 'c-blues-jam', title: 'Song: C Blues Jam', kind: 'Practice song', minutes: 11, demo: 'c-blues-jam',
          goal: 'Play a 20-second blues solo that is all yours.',
          about: ['The last song of the academy. No tab, no pattern: only you, six notes and a band.'],
          table: { head: ['Bar', 'Chord'], rows: [['1', 'C7'], ['2', 'F7'], ['3', 'G7'], ['4', 'C7']] },
          chords: ['C7', 'F7', 'G7'],
          steps: ['Strum the chords for a round, to feel the swing.', 'Play a short phrase, and leave a gap.', 'Play the same phrase again, with a different ending.', 'Come home to C with the last C7.'],
          tasks: [
            { id: 'chords', kind: 'drill', song: true, name: 'Play the chords', about: 'With the band, three times round.', exercise: strumTo({ backing: 'swing', swing: true }, 75, 'D-DUDU--', 'C7 F7 G7 C7'), goal: { rounds: 3 } },
            { id: 'song', kind: 'drill', song: true, name: 'C Blues Jam', about: 'A minute and a half to improvise.', exercise: jam('c-blues', 75, 'C7 F7 G7 C7', { backing: 'swing', swing: true }), goal: { rounds: 7 } },
            listen(jam('c-blues', 75, 'C7 C7 F7 C7 G7 C7', { backing: 'swing', swing: true }), 1, 'Your solo of about 20 seconds. Any melody is right, as long as it keeps going.', 'Your 20-second solo'),
          ],
          tips: ['Say the same thing twice, then something new. The blues has worked like that for a hundred years.'],
          quiz: [
            { ask: 'What makes a phrase sound like the blues?', answers: ['Passing through the blue note', 'Playing as fast as you can', 'Using all the strings at once'], right: 0, because: 'Gb gives it the tension, and F or G lets it go.' },
            { ask: 'Your solo sounds different from the example. Is that wrong?', answers: ['Yes', 'No, that is the point'], right: 1, because: 'It is your melody. That is what freestyle means.' },
          ],
        },
      ],
    },
  ],
}

