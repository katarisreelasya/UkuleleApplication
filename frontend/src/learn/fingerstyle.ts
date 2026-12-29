/** Course 5, Fingerstyle Flow. The last module of Core Skills has already given each finger its string. */
import type { Course } from './course'
import { listen, pickAs, songTasks } from './patterns'

const ROW = ['C', 'Am', 'F', 'G']

export const FINGERSTYLE_FLOW: Course = {
  title: 'Fingerstyle Flow', level: 'Intermediate', songs: 'intermediate',
  about: 'Pluck single strings with your thumb and fingers, and turn chords into flowing melodies.',
  modules: [
    {
      id: 'thumb-picking', number: 1, badge: 'Golden thumb', title: 'Picking with Your Thumb', about: 'Find any string with your thumb, and keep the notes even.',
      lessons: [
        {
          id: 'thumb-across', title: 'Your thumb on every string', kind: 'Fingerpicking', minutes: 6, demo: 'thumb-across',
          goal: 'Pluck G, C, E and A one by one with your thumb.',
          about: ['In Core Skills every finger had its own string. Here your thumb does it all. It gives a warm, round sound, and teaches your hand where the strings are.', 'From your chin to the floor, the strings are G, C, E and A.'],
          table: { head: ['String', 'Place'], rows: [['G', 'Fourth string, nearest your chin'], ['C', 'Third string, the lowest note'], ['E', 'Second string'], ['A', 'First string, nearest the floor']] },
          steps: ['Rest your fingers lightly on the body, below the strings.', 'Push your thumb down through the G string, and let it land on C.', 'From there, play C and land on E, then E and A.', 'Lift your thumb back up to G, and start again.'],
          tasks: [
            { id: 'open', kind: 'drill', name: 'G, C, E, A', about: 'One open string on each beat, 8 times round.', exercise: pickAs('thumb-steps', 60, 'Open'), goal: { rounds: 8 } },
            listen(pickAs('thumb-steps', 60, 'Open'), 3, 'Three times across the strings. UkeSync hears which string you pluck.'),
          ],
          mistakes: ['Pulling the string away from the body.', 'Hitting two strings at once.'],
          tips: ['Let your thumb rest on the next string after each note. It stops you from swinging too far.'],
          quiz: [
            { ask: 'Which string is nearest your chin?', answers: ['A', 'C', 'G'], right: 2, because: 'G is at the top, then C, E and A.' },
            { ask: 'Where does your thumb land after it plays G?', answers: ['On the C string', 'In the air', 'On the bridge'], right: 0, because: 'Landing on the next string keeps the movement small.' },
          ],
        },
        {
          id: 'thumb-back-and-forth', title: 'Back and forth', kind: 'Fingerpicking', minutes: 6, demo: 'thumb-back-and-forth',
          goal: 'Alternate between two strings with even notes.',
          about: ['Two strings, over and over: first G and C, then E and A. It sounds simple, but coming back up is where notes get uneven.'],
          steps: ['Play G, C, G, C, one note on each beat.', 'Go back up over the string without touching it.', 'Do the same with E, A, E, A.', 'Listen for equal gaps between the notes.'],
          tasks: [
            { id: 'low', kind: 'drill', name: 'G and C', about: 'G, C, G, C, 6 times round.', exercise: pickAs('thumb-low', 65, 'Open'), goal: { rounds: 6 } },
            { id: 'high', kind: 'drill', name: 'E and A', about: 'E, A, E, A, 6 times round.', exercise: pickAs('thumb-high', 65, 'Open'), goal: { rounds: 6 } },
            listen(pickAs('thumb-low', 65, 'Open'), 3, 'G, C, G, C, three times.', 'G and C for UkeSync'),
            { ...listen(pickAs('thumb-high', 65, 'Open'), 3, 'E, A, E, A, three times.', 'E and A for UkeSync'), id: 'listen-high' },
          ],
          mistakes: ['Brushing the string on the way back up.', 'Hurrying the second note.'],
          tips: ['Move from the joint at the base of your thumb, not from your whole arm.'],
          quiz: [
            { ask: 'What should be equal?', answers: ['The gaps between the notes', 'The pitch of the notes', 'The strings'], right: 0, because: 'Even spacing makes it sound steady.' },
            { ask: 'What does your thumb do on the way back up?', answers: ['It plays the string again', 'It passes over without touching', 'It rests on the A string'], right: 1, because: 'Only the way down makes a sound.' },
          ],
        },
        {
          id: 'thumb-on-c', title: 'Thumb picking on C', kind: 'Fingerpicking', minutes: 6, demo: 'thumb-on-c',
          goal: 'Pick through a C chord and let every note ring.',
          about: ['Hold C, and pluck its strings one after the other. Now the last note is higher: the A string is held at fret 3.'],
          chords: ['C'], check: ['C'],
          steps: ['Form C with your ring finger.', 'Pluck G, C, E and A with your thumb.', 'Keep the chord down, so the notes ring into each other.', 'Play it three times without a break.'],
          tasks: [
            { id: 'c', kind: 'drill', name: 'Pick C', about: 'One string on each beat, 6 times round.', exercise: pickAs('thumb-steps', 60, 'C'), goal: { rounds: 6 } },
            listen(pickAs('thumb-steps', 60, 'C'), 3, 'Three times through C.'),
          ],
          mistakes: ['Lifting the chord finger before the last note has rung.'],
          tips: ['If the A string sounds dull, move your ring finger closer to the fret.'],
          quiz: [
            { ask: 'Which note changes when you hold C?', answers: ['The G string', 'The A string', 'The E string'], right: 1, because: 'Your ring finger holds the A string at fret 3.' },
            { ask: 'Why keep the chord held down?', answers: ['So the notes ring into each other', 'So it gets louder', 'To play faster'], right: 0, because: 'That overlap gives picking its harp-like sound.' },
          ],
        },
        {
          id: 'gentle-strings', title: 'Song: Pehla Nasha', kind: 'Practice song', minutes: 8, demo: 'gentle-strings',
          goal: 'Pick the whole song without hitting two strings at once.',
          about: ['The chords between the verses of Pehla Nasha, from the Hindi film Jo Jeeta Wohi Sikandar. About a minute, played only with your thumb. Every chord is picked G, C, E, A.'],
          table: { head: ['Bar', 'Chord', 'Picking'], rows: ROW.map((c, i) => [`${i + 1}`, c, 'G – C – E – A']) },
          chords: ROW, check: ROW,
          steps: ['Rest your thumb on G while you count.', 'Pick one bar each of C, Am, F and G.', 'Change chords while the A string is still ringing.', 'Go four times round.'],
          tasks: [...songTasks('Pehla Nasha', pickAs('thumb-steps', 60, 'C Am F G', { backing: 'strings' }), 4, 'One string at a time, all the way through.'), listen(pickAs('thumb-steps', 60, 'C Am F G', { backing: 'strings' }), 1, 'Once through the four chords. UkeSync checks every string.')],
          tips: ['Place the finger for the G string first in each chord, because that note comes first.'],
          quiz: [
            { ask: 'In which order do you pluck the strings?', answers: ['A, E, C, G', 'G, C, E, A', 'C, G, A, E'], right: 1, because: 'From your chin to the floor.' },
            { ask: 'You hear two strings at once. What helps?', answers: ['Smaller thumb movements', 'Playing louder', 'Using your nail'], right: 0, because: 'A small movement stops before it reaches the next string.' },
          ],
        },
      ],
    },
    {
      id: 'picking-fingers', number: 2, badge: 'Free fingers', title: 'Picking with Your Fingers', about: 'New orders for your four fingers, and a song that puts them to work.',
      lessons: [
        {
          id: 'forward-roll', title: 'The forward roll, warmed up', kind: 'Fingerpicking', minutes: 6, demo: 'forward-roll',
          goal: 'Play thumb, index, middle, ring evenly on C.',
          about: ['You know this one from Finger and Chord Magic. It is the starting point for every other pattern, so check that it is steady first.', 'Songbooks often write the ring finger as A, for its Spanish name. UkeSync writes R, so that it is not mixed up with the A string.'],
          table: { head: ['Finger', 'Here', 'In songbooks', 'String'], rows: [['Thumb', 'T', 'T or P', 'G'], ['Index', 'I', 'I', 'C'], ['Middle', 'M', 'M', 'E'], ['Ring', 'R', 'A', 'A']] },
          chords: ['C'],
          steps: ['Rest all four fingertips on their strings.', 'Pluck thumb, index, middle, ring.', 'Put the fingers back one at a time, in the same order.', 'Keep your hand still.'],
          tasks: [
            { id: 'roll', kind: 'drill', name: 'T – I – M – R', about: 'On C, 6 times round.', exercise: pickAs('steps', 65, 'C'), goal: { rounds: 6 } },
            listen(pickAs('steps', 65, 'C'), 3, 'Three times round. UkeSync checks the order of the strings.'),
          ],
          tips: ['Four equal notes are worth more than eight quick ones.'],
          quiz: [
            { ask: 'A songbook says T – I – M – A. Which finger is A?', answers: ['The ring finger', 'The thumb', 'The little finger'], right: 0, because: 'A is short for its Spanish name, anular.' },
            { ask: 'Which finger plays the E string?', answers: ['Index', 'Middle', 'Ring'], right: 1, because: 'Thumb G, index C, middle E, ring A.' },
          ],
        },
        {
          id: 'reverse-roll', title: 'The reverse roll', kind: 'Fingerpicking', minutes: 7, demo: 'reverse-roll',
          goal: 'Start with your ring finger and roll back to the thumb.',
          about: ['Now the other way: ring, middle, index, thumb. It starts high and falls. Your ring finger is the weakest one, so give it time.'],
          chords: ['C'],
          steps: ['Rest your fingers on their strings.', 'Pluck A with your ring finger.', 'Follow with E, C and G.', 'Start again without a pause between thumb and ring finger.'],
          tasks: [
            { id: 'open', kind: 'drill', name: 'On open strings', about: 'Ring, middle, index, thumb. 6 times round.', exercise: pickAs('reverse', 55, 'Open'), goal: { rounds: 6 } },
            { id: 'c', kind: 'drill', name: 'On C', about: 'The same with C held, 6 times round.', exercise: pickAs('reverse', 60, 'C'), goal: { rounds: 6 } },
            listen(pickAs('reverse', 60, 'C'), 3, 'Three times round, starting with the ring finger.'),
          ],
          mistakes: ['A weak first note. Give the ring finger a little more.', 'The thumb coming in early.'],
          tips: ['Play forward once, then backward once, to feel the difference.'],
          quiz: [
            { ask: 'Which finger starts the reverse roll?', answers: ['The thumb', 'The ring finger', 'The index finger'], right: 1, because: 'Ring, middle, index, thumb.' },
            { ask: 'In which order do the strings sound?', answers: ['A, E, C, G', 'G, C, E, A', 'E, A, G, C'], right: 0, because: 'From the ring finger back to the thumb.' },
          ],
        },
        {
          id: 'crossing-pattern', title: 'The crossing pattern', kind: 'Fingerpicking', minutes: 7, demo: 'crossing-pattern',
          goal: 'Play thumb, middle, index, ring without a tangle.',
          about: ['Here the two middle fingers swap places: thumb, middle, index, ring. The notes jump instead of climbing, and it sounds more like a tune.'],
          chords: ['Am'],
          steps: ['Say it first: thumb, middle, index, ring.', 'Play it on open strings, as slowly as you like.', 'Add an Am chord.', 'Keep the rhythm steady, even where the order feels strange.'],
          tasks: [
            { id: 'open', kind: 'drill', name: 'On open strings', about: 'G, E, C, A, 6 times round.', exercise: pickAs('crossing', 50, 'Open'), goal: { rounds: 6 } },
            { id: 'am', kind: 'drill', name: 'On Am', about: 'The same with Am held, 6 times round.', exercise: pickAs('crossing', 60, 'Am'), goal: { rounds: 6 } },
            listen(pickAs('crossing', 60, 'Am'), 3, 'Three times round. If two fingers swap, UkeSync shows you which.'),
          ],
          mistakes: ['Falling back into the forward roll.'],
          tips: ['Practise only middle and index for a while: E, C, E, C.'],
          quiz: [
            { ask: 'Which finger comes right after the thumb?', answers: ['Index', 'Middle', 'Ring'], right: 1, because: 'Thumb, middle, index, ring.' },
            { ask: 'Listen. Which pattern is this?', hear: pickAs('crossing', 70, 'C C'), answers: ['The forward roll', 'The reverse roll', 'The crossing pattern'], right: 2, because: 'It jumps up, back down, and up again.' },
          ],
        },
        {
          id: 'fingerstyle-dreams', title: 'Song: Raabta', kind: 'Practice song', minutes: 9, demo: 'fingerstyle-dreams',
          goal: 'Pick the whole song with clear single notes.',
          about: ['The chords of Raabta, from the Hindi film Agent Vinod, with the forward roll. When it feels easy, play it again with the reverse roll: the same song sounds quite different.'],
          table: { head: ['Bar', 'Chord', 'Picking'], rows: [['1 to 4', 'C, Am, C, Am', 'T – I – M – R'], ['5 to 8', 'F, F, G, G', 'T – I – M – R']] },
          chords: ROW, check: ROW,
          steps: ['Rest your fingers on their strings while you count.', 'Pick C and Am twice, a bar each, then two bars of F and two of G.', 'Keep the picking hand going while the chord changes.', 'Go twice round.'],
          tasks: [
            ...songTasks('Raabta', pickAs('steps', 65, 'C Am C Am F F G G', { backing: 'strings' }), 2, 'Every note clear.'),
            { id: 'reverse', kind: 'drill', song: true, name: 'With the reverse roll', about: 'The same chords, from the ring finger back to the thumb. Twice round.', exercise: pickAs('reverse', 65, 'C Am C Am F F G G', { backing: 'strings' }), goal: { rounds: 2 } },
            listen(pickAs('steps', 65, 'C Am C Am F F G G', { backing: 'strings' }), 1, 'Once through the eight bars, T – I – M – R.'),
          ],
          tips: ['Only the first note of a bar has to be ready on time. The other fingers can land just before they are needed.'],
          quiz: [
            { ask: 'What happens to your picking hand at a chord change?', answers: ['It waits', 'It keeps going', 'It strums once'], right: 1, because: 'A steady picking hand hides the change.' },
            { ask: 'Which finger of the chord must be ready first in the forward roll?', answers: ['The one on the G string', 'The one on the A string', 'All at once'], right: 0, because: 'The thumb plays G first, so that note is needed first.' },
          ],
        },
      ],
    },
  ],
}
