import type { Chord } from '../types'
import { CLASSES, type ClassLesson, type Exercise, type UkuleleClass } from './classes'
import { CHORD_EXPLORER } from './chordExplorer'
import { CORE_SKILLS } from './core'
import type { DemoName, PartId } from './demos'
import { FINGERSTYLE_FLOW } from './fingerstyle'
import { FREESTYLE } from './freestyle'
import { DOWN_UPS, DOWNS, ONE_AND_THREE, songTasks, strokes, strum } from './patterns'
import { STRUM_MASTERY } from './strumMastery'

export type Goal = { rounds: number } | { seconds: number }

export type Task = { id: string; name: string; about: string } & (
  /** A `song` stops after its rounds. In a `solo` the player is the only ukulele. */
  | { kind: 'drill'; exercise: Exercise; goal: Goal; song?: boolean; solo?: boolean }
  /** Played for the microphone, `rounds` times through, and judged */
  | { kind: 'listen'; exercise: Exercise; rounds: number }
  /** The Chord Master Test */
  | { kind: 'test' }
  | { kind: 'hold'; seconds: number }
  | { kind: 'tuner' }
  | { kind: 'parts'; find: PartId[] }
)

export interface Question {
  ask: string
  answers: string[]
  /** Index of the right one */
  right: number
  /** Why, shown once it is answered */
  because: string
  /** Something to listen to before answering */
  hear?: Exercise
}

export interface CourseLesson {
  id: string
  title: string
  goal: string
  kind: string
  minutes: number
  /** The animated demonstration, from demos.json. A film saved as public/lessons/<lesson id>.mp4 takes its place. */
  demo: DemoName
  about: string[]
  table?: { head: string[]; rows: string[][] }
  /** Chords shown as diagrams that can be played */
  chords?: string[]
  /** Chords to play for the microphone, three times each */
  check?: string[]
  steps: string[]
  tasks: Task[]
  mistakes?: string[]
  tips?: string[]
  quiz: Question[]
}

export interface Module {
  id: string
  number: number
  /** Name of the badge for finishing it */
  badge: string
  title: string
  about: string
  lessons: CourseLesson[]
}

export interface Course {
  title: string
  about: string
  level: string
  modules: Module[]
  /** How hard its practice songs are, for the Songs tab */
  songs: 'beginner' | 'intermediate' | 'advanced'
}

export const COURSES: Course[] = [
  {
    title: 'Basics', level: 'Beginner', songs: 'beginner', about: 'Learn the instrument, your first four chords, and play a whole progression.',
    modules: [
      {
        id: 'getting-started', number: 1, badge: 'Off to a start', title: 'Getting Started', about: 'Learn how your ukulele works, tune it, and play your first chord and song.',
        lessons: [
          {
            id: 'start-journey', title: 'Start your ukulele journey', kind: 'Introduction', minutes: 5, demo: 'parts',
            goal: 'Know what a ukulele is, and name its parts.',
            about: [
              'The ukulele is a small instrument with four strings that comes from Hawaii. It is friendly to beginners: with a few easy chords you can play thousands of songs.',
              'There are four common sizes. This course uses the soprano, and everything in it works the same on a concert or tenor.',
            ],
            table: {
              head: ['Type', 'What it is like'],
              rows: [
                ['Soprano', 'The smallest, with the traditional sound'],
                ['Concert', 'Slightly larger, with a fuller sound'],
                ['Tenor', 'A larger body and a deeper sound'],
                ['Baritone', 'The largest. It is tuned lower, so its chord shapes have other names'],
              ],
            },
            steps: [
              'Headstock: the end that holds the tuning pegs.',
              'Tuning pegs: turn them to make a string tighter or looser.',
              'Nut: the small strip between the headstock and the fretboard.',
              'Neck: the long part you hold.',
              'Frets: the metal lines that change the notes.',
              'Sound hole: lets the sound out.',
              'Bridge: holds the strings on the body.',
            ],
            tasks: [{ id: 'parts', kind: 'parts', name: 'Find the parts', about: 'Press each part on the picture. Get at least five right the first time.', find: ['headstock', 'pegs', 'nut', 'neck', 'frets', 'hole', 'bridge'] }],
            tips: ['Point to each part on your own ukulele as well, and say its name out loud.'],
            quiz: [
              { ask: 'How many strings does a ukulele have?', answers: ['Six', 'Four', 'Five'], right: 1, because: 'Four: G, C, E and A.' },
              { ask: 'Which ukulele is the smallest?', answers: ['Tenor', 'Baritone', 'Soprano'], right: 2, because: 'The soprano is the smallest, and has the traditional sound.' },
            ],
          },
          {
            id: 'hold-it', title: 'How to hold your ukulele', kind: 'Practical', minutes: 5, demo: 'hold',
            goal: 'Hold it steady and stay relaxed.',
            about: [
              'A good position makes everything after this easier. Your ukulele should stay in place almost by itself, so that both hands are free to play.',
              'Usually the right hand strums and the left hand makes the chords. If you play the other way round, turn on Left-handed view at the bottom of the page.',
            ],
            steps: [
              'Sit comfortably with your back straight.',
              'Place the body of the ukulele against your chest.',
              'Rest your right forearm on the lower part of the body, to hold it there.',
              'Hold the neck with your left hand.',
              'Keep your left thumb behind the neck.',
              'Do not squeeze the neck.',
              'Let your shoulders drop.',
            ],
            tasks: [{ id: 'hold', kind: 'hold', seconds: 30, name: 'Hold it for 30 seconds', about: 'Press Start and get into position. Then loosen your left hand: the ukulele should hardly move.' }],
            mistakes: ['Gripping the neck like a hammer.', 'Leaning over to look at the strings.', 'Letting the neck point down at the floor.', 'Lifting your shoulders.'],
            tips: ['If it keeps slipping, sit on a chair without arms, or use a strap.'],
            quiz: [
              { ask: 'What keeps the ukulele in place?', answers: ['Your forearm and chest', 'A tight grip on the neck', 'Your knees'], right: 0, because: 'The forearm holds it against your chest, so your left hand is free to change chords.' },
              { ask: 'Where does your left thumb go?', answers: ['On top of the strings', 'Behind the neck', 'On the sound hole'], right: 1, because: 'Behind the neck, where it supports your fingers.' },
            ],
          },
          {
            id: 'tune-it', title: 'How to tune your ukulele', kind: 'Essential skill', minutes: 7, demo: 'tune',
            goal: 'Tune all four strings to G, C, E and A.',
            about: [
              'Even the right chord sounds wrong on a ukulele that is out of tune. Tune up every time you play. New strings stretch, so they need it more often.',
              'In playing position, from the string nearest your chin to the one nearest the floor, the strings are G, C, E and A.',
            ],
            table: { head: ['String', 'Number', 'Where'], rows: [['G', '4th', 'Nearest your chin'], ['C', '3rd', 'The thickest'], ['E', '2nd', ''], ['A', '1st', 'Nearest the floor']] },
            steps: [
              'Open Practice, start the tuner and allow the microphone.',
              'Pluck the G string on its own.',
              'Check that the needle moves. Left is too low, right is too high.',
              'Turn that string’s peg slowly until the needle points straight up.',
              'Do the same with C, E and A.',
              'Pluck each string once more to check it.',
            ],
            tasks: [{ id: 'tuner', kind: 'tuner', name: 'Tune all four strings', about: 'Pluck one string at a time. The tuner moves on by itself when a string is right.' }],
            mistakes: ['Turning the peg quickly. Small turns are safer for the string.', 'Turning the peg of another string. Follow the string up to its peg.', 'Plucking two strings at once.'],
            tips: ['If you go too high, loosen the string below the note and come back up. It stays in tune longer.'],
            quiz: [
              { ask: 'What is standard tuning, from the string nearest your chin?', answers: ['A, E, C, G', 'G, C, E, A', 'C, G, A, E'], right: 1, because: 'G, C, E, A. Some people remember it as "Good Cats Eat Apples".' },
              { ask: 'The needle points left, to "Too low". What do you do?', answers: ['Loosen the string', 'Pluck harder', 'Tighten the string slowly'], right: 2, because: 'A tighter string sounds higher.' },
            ],
          },
          {
            id: 'learn-strum', title: 'Learn to strum', kind: 'Practical', minutes: 8, demo: 'strum',
            goal: 'Play even downstrokes and upstrokes.',
            about: [
              'Strumming means brushing across the strings to make a rhythm. Your index finger does the work, and your wrist does the moving.',
              'A downstroke (↓) goes from the G string to the A string. An upstroke (↑) comes back, from A to G.',
            ],
            steps: [
              'Leave all the strings open. No chord yet.',
              'Point your index finger at the strings, near where the neck meets the body.',
              'Brush down with your nail across all four strings.',
              'Brush back up with the soft side of your fingertip.',
              'Count "1, 2, 3, 4" for downstrokes, and "1 and 2 and 3 and 4 and" for down and up.',
            ],
            tasks: [
              { id: 'downs', kind: 'drill', name: 'All downstrokes', about: 'One downstroke on every beat. Play the pattern 10 times.', exercise: strum(60, DOWNS, 'Open'), goal: { rounds: 10 } },
              { id: 'down-ups', kind: 'drill', name: 'Down and up', about: 'Down on the number, up on "and". Play the pattern 10 times.', exercise: strum(60, DOWN_UPS, 'Open'), goal: { rounds: 10 } },
            ],
            mistakes: ['Moving the whole arm instead of the wrist.', 'Hitting the strings hard.', 'Stopping between strokes.'],
            tips: ['Start slowly.', 'Swing your wrist as if shaking water off your hand.', 'Upstrokes can be lighter. It is fine if they miss the G string.'],
            quiz: [
              { ask: 'Which way does a downstroke go?', answers: ['From the G string to the A string', 'From the A string to the G string', 'Along one string'], right: 0, because: 'Down, towards the floor: G, C, E, then A.' },
              { ask: 'In "1 and 2 and", when do you strum up?', answers: ['On the numbers', 'On every "and"', 'Only on 2'], right: 1, because: 'Down on the numbers, up on every "and".' },
            ],
          },
          {
            id: 'first-song', title: 'Play your first song', kind: 'First song', minutes: 10, demo: 'first-song',
            goal: 'Play four bars of C without stopping.',
            about: [
              'You need only one finger for your first chord, C major. Put it together with four downstrokes and you are playing music.',
              'Songs are made of bars. Each bar here has four beats, and you strum once on each beat.',
            ],
            table: { head: ['Bar', 'Chord', 'Strumming'], rows: [1, 2, 3, 4].map((bar) => [`${bar}`, 'C', '↓ ↓ ↓ ↓']) },
            chords: ['C'],
            steps: [
              'Put your ring finger (3) on the A string, at the third fret.',
              'Keep it close behind the metal fret.',
              'Strum all four strings down, once on each beat.',
              'Count 1, 2, 3, 4 and go straight into the next bar.',
            ],
            tasks: [{ id: 'song', kind: 'drill', name: 'Your first song', about: 'Four bars of C, four times round, in time with the click.', exercise: strum(60, DOWNS, 'C', 'C', 'C', 'C'), goal: { rounds: 4 } }],
            tips: ['Missed a strum? Do not go back. Join in again on the next beat.', 'Tap your foot on every beat.'],
            quiz: [
              { ask: 'How many beats are in each bar of this song?', answers: ['Two', 'Three', 'Four'], right: 2, because: 'Four beats: 1, 2, 3, 4.' },
              { ask: 'You miss a strum. What is best?', answers: ['Start again from the beginning', 'Keep counting and join in on the next beat', 'Stop and check your finger'], right: 1, because: 'Keeping the beat matters more than one strum.' },
            ],
          },
          {
            id: 'c-major', title: 'Learn C major', kind: 'Chord lesson', minutes: 7, demo: 'c-major',
            goal: 'Play a clear C, with every string ringing.',
            about: ['You have already strummed it. Now make it sound clean. C major is a bright, happy chord, and you will meet it in most songs.',
              'In pictures of the neck, the A string is at the top, as in tab. That is how it looks when you lean over your ukulele: A is the one nearest the floor.'],
            chords: ['C'], check: ['C'],
            steps: [
              'Place your ring finger on the third fret of the A string.',
              'Leave the other three strings open.',
              'Press just firmly enough to stop any buzzing.',
              'Strum all four strings.',
              'Listen, then pluck the strings one at a time. Each should ring.',
            ],
            tasks: [{ id: 'clean', kind: 'drill', name: 'Place, strum, lift', about: 'One bar of C, then one bar to lift your finger and put it back. Do it 5 times.', exercise: strum(60, DOWNS, 'C', 'Lift'), goal: { rounds: 5 } }],
            mistakes: ['Pressing the wrong fret. Count three spaces from the nut.', 'Touching the E string next to it.', 'Pressing right on top of the metal fret.', 'Pressing much harder than you need to.'],
            tips: ['Use the tip of your finger, not the flat part.', 'Your ring finger may feel weak at first. It gets stronger in a few days.'],
            quiz: [
              { ask: 'Which finger plays C major?', answers: ['Index', 'Middle', 'Ring'], right: 2, because: 'The ring finger, so your index and middle are free for the next chord.' },
              { ask: 'Where do you press?', answers: ['A string, third fret', 'G string, second fret', 'A string, second fret'], right: 0, because: 'The third fret of the A string. The others stay open.' },
              { ask: 'The note buzzes. What do you try first?', answers: ['Strum harder', 'Move closer to the fret', 'Loosen the string'], right: 1, because: 'Just behind the metal fret, a light press is enough.' },
            ],
          },
          {
            id: 'first-steps-jam', title: 'Song: First Steps Jam', kind: 'Practice song', minutes: 6, demo: 'first-steps-jam',
            goal: 'Play a whole song with a band.',
            about: [
              'Time to use everything from this module: a steady beat, downstrokes, upstrokes and your C chord.',
              'The song goes between C and open strings. Open strings make a soft chord of their own, so with one finger you already have two sounds.',
            ],
            table: { head: ['Bars', 'Chord', 'Strumming'], rows: [['1 and 2', 'C, then open', '↓ ↓ ↓ ↓'], ['3 and 4', 'C, then open', '↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑']] },
            chords: ['C'],
            steps: ['Wait for the count of four.', 'Play a bar of C with four downstrokes.', 'Lift your ring finger, and play a bar of open strings.', 'Do both again, now with down and up strokes.', 'Go four times round.'],
            tasks: songTasks('First Steps Jam', { ...strum(65, DOWNS, 'C', 'Open', 'C', 'Open'), backing: 'easy', patterns: [DOWNS, DOWNS, DOWN_UPS, DOWN_UPS] }, 4, 'Keep going from the first bar to the last.'),
            tips: ['Keep your ring finger close above the third fret while the strings are open.'],
            quiz: [
              { ask: 'What changes in the third bar?', answers: ['The upstrokes come in', 'The band stops', 'A new chord starts'], right: 0, because: 'Bars 1 and 2 have only downstrokes. Bars 3 and 4 go down and up.' },
              { ask: 'What do you do for the open strings?', answers: ['Stop strumming', 'Lift your ring finger and keep strumming', 'Press harder'], right: 1, because: 'No fingers down, and the strumming goes on.' },
            ],
          },
        ],
      },
      {
        id: 'first-chords', number: 2, badge: 'Four-chord player', title: 'Your First Chords and Strumming', about: 'Add Am, F and G, count beats, and play your first chord progression.',
        lessons: [
          {
            id: 'a-minor', title: 'Learn A minor (Am)', kind: 'New chord', minutes: 6, demo: 'a-minor',
            goal: 'Play Am with one finger.',
            about: ['A minor also takes only one finger. It sounds soft and a little sad, which makes it a good partner for the bright C.'],
            chords: ['Am'], check: ['Am'],
            steps: [
              'Hold your ukulele in playing position.',
              'Find the G string, the one nearest your chin.',
              'Place your middle finger on its second fret.',
              'Leave C, E and A open.',
              'Press firmly, and strum all four strings.',
            ],
            tasks: [{ id: 'am', kind: 'drill', name: 'Am, then let go', about: 'Four downstrokes, then lift your finger for a bar and put it back. Do it 10 times.', exercise: strum(60, DOWNS, 'Am', 'Lift'), goal: { rounds: 10 } }],
            mistakes: ['Using your index finger. The middle one leaves the index free for F.', 'Leaning on the C string.'],
            tips: ['Curve your finger so only its tip touches the string.'],
            quiz: [
              { ask: 'Where does your finger go for Am?', answers: ['A string, second fret', 'G string, second fret', 'G string, third fret'], right: 1, because: 'Middle finger, second fret of the G string.' },
              { ask: 'How does a minor chord often sound?', answers: ['Bright and happy', 'Exactly like a major chord', 'Soft and a little sad'], right: 2, because: 'Minor chords tend to sound softer or sadder than major ones.' },
            ],
          },
          {
            id: 'f-major', title: 'Learn F major', kind: 'New chord', minutes: 7, demo: 'f-major',
            goal: 'Use two fingers, and change from C to F.',
            about: ['F is Am with one finger added. If you can play Am, you are already halfway there.'],
            chords: ['F'], check: ['F'],
            steps: [
              'Place your index finger on the first fret of the E string.',
              'Place your middle finger on the second fret of the G string.',
              'Keep both fingers curved.',
              'Check that neither one touches the C or A string.',
              'Strum all four strings.',
            ],
            tasks: [
              { id: 'f', kind: 'drill', name: 'Hold F', about: 'Four downstrokes a bar, four bars.', exercise: strum(60, DOWNS, 'F'), goal: { rounds: 4 } },
              { id: 'c-f', kind: 'drill', name: 'Change from C to F', about: 'One bar of each, 10 times. Do not rush the change.', exercise: strum(60, DOWNS, 'C', 'F'), goal: { rounds: 10 } },
            ],
            mistakes: ['The index finger lying flat, so the A string goes quiet.', 'Putting the fingers down one after the other when you change.'],
            tips: ['Strum only on beats 1, 2 and 3 at first. Use beat 4 to move.'],
            quiz: [
              { ask: 'Which strings stay open in F?', answers: ['G and E', 'C and A', 'E and A'], right: 1, because: 'Your fingers are on E and G, so C and A ring open.' },
              { ask: 'From Am to F, what do you do?', answers: ['Add the index finger', 'Move every finger', 'Add the little finger'], right: 0, because: 'The middle finger is already in place. Add the index on the first fret of E.' },
            ],
          },
          {
            id: 'beats-1-3', title: 'Strumming on beats 1 and 3', kind: 'Rhythm lesson', minutes: 8, demo: 'beats',
            goal: 'Count four beats, and strum on two of them.',
            about: [
              'Most beginner songs are in 4/4 time: you count 1, 2, 3, 4, and then start again at 1. Each number is one beat.',
              'You do not have to strum on every beat. Strumming only on 1 and 3 gives a calm sound, and more time to change chords.',
            ],
            table: { head: ['Beat', '1', '2', '3', '4'], rows: [['Hand', '↓', '•', '↓', '•'], ['', 'Strum', 'Rest', 'Strum', 'Rest']] },
            chords: ['C'],
            steps: [
              'Hold C major.',
              'Count 1, 2, 3, 4 out loud.',
              'Strum down on 1.',
              'On 2, keep your hand moving gently, without touching the strings.',
              'Strum down on 3.',
              'Rest on 4, then start again.',
            ],
            tasks: [
              { id: 'slow', kind: 'drill', name: 'One minute at 60 BPM', about: 'Slow and steady. Count out loud.', exercise: strum(60, ONE_AND_THREE, 'C'), goal: { seconds: 60 } },
              { id: 'faster', kind: 'drill', name: 'One minute at 80 BPM', about: 'The same pattern, a little quicker.', exercise: strum(80, ONE_AND_THREE, 'C'), goal: { seconds: 60 } },
            ],
            mistakes: ['Freezing your hand on beats 2 and 4.', 'Counting faster when it feels easy.'],
            tips: ['BPM means beats per minute. 60 BPM is one beat every second.'],
            quiz: [
              { ask: 'What do you do on beats 2 and 4?', answers: ['Strum up', 'Let your hand move without touching the strings', 'Take your hand away'], right: 1, because: 'A hand that keeps moving keeps you in time.' },
              { ask: 'How many beats are in a bar of 4/4?', answers: ['Four', 'Two', 'Eight'], right: 0, because: 'Four: 1, 2, 3, 4.' },
            ],
          },
          {
            id: 'g-major', title: 'Learn G major', kind: 'New chord', minutes: 8, demo: 'g-major',
            goal: 'Set three fingers down as one shape.',
            about: ['G major is very common, and the first chord here that needs three fingers. It feels crowded at first. That is normal, and it passes.'],
            chords: ['G'], check: ['G'],
            steps: [
              'Place your index finger on the C string, second fret.',
              'Place your middle finger on the A string, second fret.',
              'Place your ring finger on the E string, third fret.',
              'Keep all three fingers curved. They make a small triangle.',
              'Leave the G string open, and strum all four strings.',
            ],
            tasks: [{ id: 'g', kind: 'drill', name: 'Form G, then let go', about: 'Four strums, then lift all three fingers for a bar and form G again. Do it 10 times.', exercise: strum(60, DOWNS, 'G', 'Lift'), goal: { rounds: 10 } }],
            mistakes: ['Middle and ring fingers swapped.', 'Flat fingers that mute the string beside them.', 'Holding your breath!'],
            tips: ['Lift your fingers only a little, and keep the triangle shape in the air.', 'Put your thumb behind the second fret for support.'],
            quiz: [
              { ask: 'Which string stays open in G major?', answers: ['The A string', 'The C string', 'The G string'], right: 2, because: 'The G string is already a G, so it rings open.' },
              { ask: 'Which finger goes on the third fret?', answers: ['Ring', 'Index', 'Middle'], right: 0, because: 'The ring finger, on the E string.' },
            ],
          },
          {
            id: 'four-chord-progression', title: 'Your first four-chord progression', kind: 'Milestone', minutes: 12, demo: 'progression',
            goal: 'Play C, Am, F and G five times without stopping.',
            about: [
              'This is where it all comes together. A progression is a row of chords that repeats, and C, Am, F, G is one of the most useful there is.',
              'Give each chord one bar of four beats. The change happens just before the next beat 1.',
            ],
            table: { head: ['Bar', 'Chord', 'Count'], rows: ['C', 'Am', 'F', 'G'].map((chord, i) => [`${i + 1}`, chord, '1 – 2 – 3 – 4']) },
            chords: ['C', 'Am', 'F', 'G'],
            steps: ['Hold C and strum four times.', 'Change to Am and strum four times.', 'Change to F and strum four times.', 'Change to G and strum four times.', 'Go back to C, and play the whole row five times.'],
            tasks: [
              { id: 'easy', kind: 'drill', name: 'Strum on 1 and 3', about: 'Two strums per chord, so you have time to change. Five times round.', exercise: strum(60, ONE_AND_THREE, 'C', 'Am', 'F', 'G'), goal: { rounds: 5 } },
              { id: 'full', kind: 'drill', name: 'Four downstrokes', about: 'Four strums per chord, five times round, without losing the beat.', exercise: strum(60, DOWNS, 'C', 'Am', 'F', 'G'), goal: { rounds: 5 } },
            ],
            mistakes: ['Stopping to fix a chord. Keep the beat, and fix it next time round.', 'Lifting the middle finger between Am and F. It stays down.'],
            tips: ['F to G is the hardest change. Practise just those two for a minute.', 'When 60 BPM feels easy, try 80, then 100.'],
            quiz: [
              { ask: 'What is the order of the chords?', answers: ['C, F, Am, G', 'C, Am, F, G', 'G, F, Am, C'], right: 1, because: 'C, Am, F, G, and then back to C.' },
              { ask: 'Which finger stays down from Am to F?', answers: ['The middle finger', 'The ring finger', 'None of them'], right: 0, because: 'The middle finger stays on the G string, second fret.' },
            ],
          },
          {
            id: 'four-chord-stroll', title: 'Song: Papa Kehte Hain', kind: 'Practice song', minutes: 8, demo: 'four-chord-stroll',
            goal: 'Play your four chords with two kinds of strumming.',
            about: ['The same four chords as in the last lesson, but now they are a song: Papa Kehte Hain, from the Hindi film Qayamat Se Qayamat Tak. Our version starts calmly, with strums on 1 and 3, and then picks up with four in a bar and a few upstrokes.'],
            table: { head: ['Bars', 'Chords', 'Strumming'], rows: [['1 to 4', 'C, Am, F, G', '↓ • ↓ •'], ['5 to 8', 'C, Am, F, G', '↓ ↓ ↓ ↓↑']] },
            chords: ['C', 'Am', 'F', 'G'],
            steps: ['Wait for the count of four.', 'Play C, Am, F and G, strumming on 1 and 3.', 'Play them again with four downstrokes, and an upstroke at the end of each bar.', 'Go twice round.'],
            tasks: songTasks('Papa Kehte Hain', { ...strum(70, DOWNS, 'C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'), backing: 'easy', patterns: [...Array(4).fill(ONE_AND_THREE), ...Array(4).fill(strokes('D-D-D-DU'))] }, 2, 'Do not stop, even if a change goes wrong.'),
            tips: ['The last upstroke may ring on open strings while your fingers are already moving.'],
            quiz: [
              { ask: 'How does the song begin?', answers: ['With strums on 1 and 3', 'With eight quick strums', 'With upstrokes only'], right: 0, because: 'Two strums in a bar, so there is plenty of time to change.' },
              { ask: 'A change goes wrong. What do you do?', answers: ['Start the song again', 'Stop the band', 'Keep strumming, and catch the next chord'], right: 2, because: 'The beat goes on, and so do you.' },
            ],
          },
        ],
      },
    ],
  },
  CORE_SKILLS,
  STRUM_MASTERY,
  CHORD_EXPLORER,
  FINGERSTYLE_FLOW,
  FREESTYLE,
]

export const COURSE_LESSONS = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons))

const isSong = (lesson: CourseLesson) => lesson.tasks.some((t) => t.kind === 'drill' && t.song)
/** The practice song of each module, for the Songs tab */
export const COURSE_SONGS = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.filter(isSong).map((l) => ({ id: l.id, title: l.title.replace('Song: ', ''), level: c.songs, about: `${c.title}, module ${m.number}` }))))

/** E is held differently in the lessons from the chord library: a stretch instead of three strings at the fourth fret. Both have the same notes. */
export const taught = (chords: Chord[]) => chords.map((c) => (c.name === 'E' ? { ...c, frets: [1, 4, 0, 2], fingers: [1, 4, 0, 2] } : c))

/** Everything in the Learn tab in order: the courses, then the short extra lessons */
export const GROUPS: (Module | UkuleleClass)[] = [...COURSES.flatMap((c) => c.modules), ...CLASSES]
export const EVERY_LESSON: (CourseLesson | ClassLesson)[] = GROUPS.flatMap((g): (CourseLesson | ClassLesson)[] => g.lessons)
