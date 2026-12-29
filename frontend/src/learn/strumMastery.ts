/** Course 3, Strum Mastery */
import type { Course } from './course'
import { listen, songTasks, strum, strokes, strumTo } from './patterns'


export const STRUM_MASTERY: Course = {
  title: 'Strum Mastery', level: 'Beginner to intermediate', songs: 'intermediate',
  about: 'Accents, muted strums and triplets: the touches that make a strum sound like music.',
  modules: [
    {
      id: 'accents', number: 1, badge: 'Strong and soft', title: 'Accents', about: 'Make some beats stand out, and control how loud you play.',
      lessons: [
        {
          id: 'what-accents-are', title: 'What accents are', kind: 'Rhythm lesson', minutes: 7, demo: 'accents',
          goal: 'Make the beats you choose stronger than the others.',
          about: ['An accent is a beat played louder than the ones around it. Clap LOUD, soft, soft, soft: the first clap tells everyone where the bar begins.', 'Move the accents and the feeling changes. On beat 1 it sounds steady. On 2 and 4 it starts to groove.'],
          table: { head: ['Beat', '1', '2', '3', '4'], rows: [['Accent on 1', 'STRONG', 'soft', 'soft', 'soft'], ['Accent on 2 and 4', 'soft', 'STRONG', 'soft', 'STRONG']] },
          chords: ['C'],
          steps: ['Hold C and strum down softly on every beat.', 'On beat 1, let your hand fall from a little higher.', 'Go straight back to soft for 2, 3 and 4.', 'Then move the accents to beats 2 and 4.'],
          tasks: [
            { id: 'one', kind: 'drill', name: 'Accent on beat 1', about: 'One strong strum, then three soft ones. 8 times round.', exercise: strum(70, strokes('A-s-s-s-'), 'C'), goal: { rounds: 8 } },
            { id: 'two-four', kind: 'drill', name: 'Accents on 2 and 4', about: 'Soft, strong, soft, strong. 8 times round.', exercise: strum(70, strokes('s-A-s-A-'), 'C'), goal: { rounds: 8 } },
            listen(strum(70, strokes('A-s-s-s-'), 'C'), 4, 'Four bars with the accent on beat 1. UkeSync listens for strong and soft.'),
          ],
          mistakes: ['Speeding up on the strong beat.', 'Making every beat strong. Without soft beats there are no accents.'],
          tips: ['It is easier to play the soft beats softer than the strong ones louder.'],
          quiz: [
            { ask: 'Listen. Where are the accents?', hear: strum(80, strokes('s-A-s-A-'), 'C', 'C'), answers: ['On beat 1', 'On beats 2 and 4', 'On every beat'], right: 1, because: 'Soft, STRONG, soft, STRONG.' },
            { ask: 'What is an accent?', answers: ['A beat that is louder than its neighbours', 'A beat that is left out', 'A faster beat'], right: 0, because: 'The timing stays the same. Only the loudness changes.' },
          ],
        },
        {
          id: 'soft-medium-strong', title: 'Soft, medium, strong', kind: 'Technique', minutes: 6, demo: 'three-levels',
          goal: 'Play at three levels with the same relaxed wrist.',
          about: ['Loudness comes from the size and speed of your swing, not from squeezing. Your grip stays the same at every level.'],
          table: { head: ['Level', 'How'], rows: [['Soft', 'Barely brush the strings'], ['Medium', 'Your normal strum'], ['Strong', 'A slightly bigger, quicker swing']] },
          chords: ['Am'],
          steps: ['Hold Am and brush the strings as lightly as you can for one bar.', 'Play the next bar at your normal strength.', 'Play the third with a bigger swing from the wrist.', 'Go back to soft, and check that your shoulder is still loose.'],
          tasks: [
            { id: 'levels', kind: 'drill', name: 'Three bars, three levels', about: 'One bar soft, one medium, one strong. 5 times round.', exercise: { ...strum(70, strokes('D-D-D-D-'), 'Am', 'Am', 'Am'), patterns: [strokes('s-s-s-s-'), strokes('D-D-D-D-'), strokes('A-A-A-A-')] }, goal: { rounds: 5 } },
            listen({ ...strum(70, strokes('D-D-D-D-'), 'Am', 'Am', 'Am'), patterns: [strokes('s-s-s-s-'), strokes('D-D-D-D-'), strokes('A-A-A-A-')] }, 1, 'Each bar should be clearly louder than the one before.'),
          ],
          mistakes: ['Tensing your arm to get louder.', 'Digging your nail under the strings.'],
          tips: ['Start really soft. Then there is plenty of room to grow.'],
          quiz: [
            { ask: 'How do you play louder?', answers: ['Hold the strings tighter', 'Use a bigger, quicker swing', 'Stiffen your wrist'], right: 1, because: 'A loose wrist with a bigger swing gives a full sound.' },
            { ask: 'What must not change between soft and strong?', answers: ['The tempo', 'The loudness', 'The size of the swing'], right: 0, because: 'Louder does not mean faster.' },
          ],
        },
        {
          id: 'accent-groove', title: 'Song: The Life of Ram', kind: 'Practice song', minutes: 9, demo: 'accent-groove',
          goal: 'Play the whole song with strong beats 1 and 3.',
          about: ['The chords that open The Life of Ram, from the Telugu film Jaanu, with four downstrokes in a bar. The accents on 1 and 3 give it a steady, walking feel.'],
          table: { head: ['Bar', 'Chord', 'Accents'], rows: ['Am', 'G', 'F', 'G'].map((c, i) => [`${i + 1}`, c, 'STRONG – soft – STRONG – soft']) },
          chords: ['Am', 'G', 'F'], check: ['Am', 'G', 'F'],
          steps: ['Count four with the band.', 'Play Am, G, F and G, one bar each.', 'Lean into beats 1 and 3.', 'Go four times round.'],
          tasks: [...songTasks('The Life of Ram', strumTo({ backing: 'filmi' }, 80, 'A-s-A-s-', 'Am G F G'), 4, 'Keep the accents clear.'), listen(strumTo({ backing: 'filmi' }, 80, 'A-s-A-s-', 'Am G F G'), 1, 'Once through the four bars. UkeSync listens for your accents.')],
          tips: ['Beat 4 is soft, so use it to get your fingers moving to the next chord.'],
          quiz: [
            { ask: 'Which beats are strong in this song?', answers: ['2 and 4', '1 and 3', 'Only 4'], right: 1, because: 'STRONG, soft, STRONG, soft.' },
            { ask: 'Which beat is best for starting a chord change?', answers: ['The soft beat 4', 'The strong beat 1', 'Beat 2'], right: 0, because: 'A soft last beat gives your fingers time to move.' },
          ],
        },
      ],
    },
    {
      id: 'muting', number: 2, badge: 'Chop chop', title: 'Muting', about: 'Stop the strings on purpose, for a short, drum-like sound.',
      lessons: [
        {
          id: 'left-hand-muting', title: 'Muting with your fretting hand', kind: 'Technique', minutes: 8, demo: 'left-hand-muting',
          goal: 'Turn a ringing chord into a short, dry sound.',
          about: ['Muting stops the strings from ringing. You hear a short "chk" with no clear note, a bit like a drum.', 'With the fretting hand you do it by letting go only halfway: your fingers stay on the strings but stop pressing.'],
          chords: ['F'],
          steps: ['Hold F and strum once, so you hear it ring.', 'Relax your fingers until the strings lift off the frets, but keep touching them.', 'Let your free fingers lie lightly across the other strings.', 'Strum. You should hear a dry click, and no note.', 'Press down again, and the chord comes back.'],
          tasks: [
            { id: 'bars', kind: 'drill', name: 'Ring, then mute', about: 'One bar ringing, one bar muted. 5 times round.', exercise: { ...strum(65, strokes('D-D-D-D-'), 'F', 'F'), patterns: [strokes('D-D-D-D-'), strokes('X-X-X-X-')] }, goal: { rounds: 5 } },
            listen({ ...strum(65, strokes('D-D-D-D-'), 'F', 'F'), patterns: [strokes('D-D-D-D-'), strokes('X-X-X-X-')] }, 1, 'One bar that rings, one bar that does not.'),
          ],
          mistakes: ['Letting go of the strings completely. Then the open strings ring.', 'Touching with one finger only, right above a fret. That can make a bell-like tone.'],
          tips: ['Open strings need a finger too. Lay your little finger flat across them.'],
          quiz: [
            { ask: 'What do your fretting fingers do to mute?', answers: ['Press harder', 'Let go of the neck', 'Stop pressing, but keep touching'], right: 2, because: 'Touching without pressing stops the strings from ringing.' },
            { ask: 'What does a muted strum sound like?', answers: ['A short, dry click', 'A long, high note', 'Silence'], right: 0, because: 'Short and dry, more like a drum than a chord.' },
          ],
        },
        {
          id: 'palm-muting', title: 'Muting with your palm', kind: 'Technique', minutes: 7, demo: 'palm-muting',
          goal: 'Shorten the sound with your strumming hand.',
          about: ['In palm muting the edge of your strumming hand rests on the strings near the bridge, while your thumb plays. You still hear the chord, but it is short and soft.', 'A light touch keeps some of the note. A heavier one leaves only a thud.'],
          chords: ['C'],
          steps: ['Rest the outer edge of your palm on the strings, close to the bridge.', 'Hold C, and brush down with your thumb.', 'Too dead? Touch more lightly, or move closer to the bridge.', 'Still ringing? Press a little more.'],
          tasks: [{ id: 'palm', kind: 'drill', name: 'Four muted strums', about: 'Palm down for a bar, then lift it and let a bar ring. 5 times round.', exercise: { ...strum(65, strokes('D-D-D-D-'), 'C', 'C'), patterns: [strokes('X-X-X-X-'), strokes('D-D-D-D-')] }, goal: { rounds: 5 } }],
          mistakes: ['Resting your palm over the sound hole. That mutes too much.', 'Pressing so hard that the strings go sharp.'],
          tips: ['On a small ukulele there is little room. The side of your thumb can mute instead, right after each strum.'],
          quiz: [
            { ask: 'Where does your palm rest?', answers: ['Near the bridge', 'On the neck', 'On the tuning pegs'], right: 0, because: 'Close to the bridge, where the strings hardly move.' },
            { ask: 'It sounds completely dead. What helps?', answers: ['Press harder', 'Touch more lightly', 'Strum faster'], right: 1, because: 'A lighter touch lets some of the note through.' },
          ],
        },
        {
          id: 'ring-and-mute', title: 'Ring and mute in turns', kind: 'Strumming pattern', minutes: 7, demo: 'ring-and-mute',
          goal: 'Switch between ringing and muted strums on every beat.',
          about: ['Now both sounds in one bar: ring on 1 and 3, mute on 2 and 4. In the pattern, × marks a muted strum.', 'Use whichever way of muting is easier for you.'],
          table: { head: ['Beat', '1', '2', '3', '4'], rows: [['Strum', '↓', '×', '↓', '×'], ['Sound', 'rings', 'muted', 'rings', 'muted']] },
          chords: ['C'],
          steps: ['Strum C on beat 1 and let it ring.', 'Mute on beat 2.', 'Ring on 3, mute on 4.', 'Keep your strumming hand moving the same way all the time.'],
          tasks: [
            { id: 'slow', kind: 'drill', name: 'Slowly on C', about: 'Ring, mute, ring, mute. 8 times round.', exercise: strum(60, strokes('D-X-D-X-'), 'C'), goal: { rounds: 8 } },
            { id: 'faster', kind: 'drill', name: 'At the speed of the song', about: 'The same at 85 BPM, with a change to Am. 5 times round.', exercise: strum(85, strokes('D-X-D-X-'), 'C', 'Am'), goal: { rounds: 5 } },
            listen(strum(70, strokes('D-X-D-X-'), 'C'), 4, 'Four bars. UkeSync checks that beats 2 and 4 stop short.'),
          ],
          mistakes: ['Muting too late, so that the chord rings into beat 2.', 'Pausing before the muted strum.'],
          tips: ['Say "boom chk boom chk" while you play.'],
          quiz: [
            { ask: 'What does × mean in a strumming pattern?', answers: ['Skip this beat', 'A muted strum', 'A strong strum'], right: 1, because: 'You still strum, but the strings do not ring.' },
            { ask: 'Listen. Which beats are muted?', hear: strum(80, strokes('D-X-D-X-'), 'C', 'C'), answers: ['1 and 3', '2 and 4', 'None of them'], right: 1, because: 'Ring, chk, ring, chk.' },
          ],
        },
        {
          id: 'muted-rhythm-jam', title: 'Song: O Cheliya', kind: 'Practice song', minutes: 9, demo: 'muted-rhythm-jam',
          goal: 'Switch between ringing and muted strums without breaking the beat.',
          about: ['The chords of O Cheliya, from the Telugu film Premikudu. Your muted strums land together with the snare drum on 2 and 4. When they line up, you can feel it.'],
          table: { head: ['Bar', 'Chord', 'Strumming'], rows: [['1 to 4', 'C, Am, F, C', '↓ × ↓ ×'], ['5 to 8', 'C, G, F, C', '↓ × ↓ ×']] },
          chords: ['C', 'Am', 'F', 'G'], check: ['C', 'Am', 'F', 'G'],
          steps: ['Count four with the band.', 'Play one bar each of C, Am, F, C, and then C, G, F, C.', 'Put your muted strums right on the snare.', 'Go twice round.'],
          tasks: [...songTasks('O Cheliya', strumTo({ backing: 'jam' }, 85, 'D-X-D-X-', 'C Am F C C G F C'), 2, 'Keep the mutes short and on the beat.'), listen(strumTo({ backing: 'jam' }, 85, 'D-X-D-X-', 'C Am F C C G F C'), 1, 'Once through the eight bars, ringing and muted.')],
          tips: ['The muted beat 4 hides your chord change: your fingers are loose already, so move them then.'],
          quiz: [
            { ask: 'Which drum do your muted strums land with?', answers: ['The snare', 'The bass drum', 'None'], right: 0, because: 'The snare plays on 2 and 4, just like your mutes.' },
            { ask: 'When is a good moment to change chords?', answers: ['On beat 1', 'During the muted beat 4', 'On beat 3'], right: 1, because: 'Your fingers are not pressing then, so nobody hears them move.' },
          ],
        },
      ],
    },
    {
      id: 'triplets', number: 3, badge: 'Three in one', title: 'Triplets', about: 'Fit three even strums into one beat.',
      lessons: [
        {
          id: 'understand-triplets', title: 'Three strums in one beat', kind: 'Rhythm lesson', minutes: 8, demo: 'triplets',
          goal: 'Play three evenly spaced strums on every beat.',
          about: ['So far you have split a beat in two: 1 and 2 and. A triplet splits it in three equal parts: 1-trip-let, 2-trip-let.', 'Down, up, down is the usual way. The next beat then starts with another downstroke, so two downs follow each other.'],
          table: { head: ['Say', '1', 'trip', 'let'], rows: [['Hand', '↓', '↑', '↓']] },
          chords: ['C'],
          steps: ['Tap your foot slowly, and say 1-trip-let, 2-trip-let.', 'Hold C, and strum down, up, down while you say it.', 'Lift your hand quickly after the last down, ready for the next beat.', 'Keep all three the same length.'],
          tasks: [
            { id: 'slow', kind: 'drill', name: 'Slowly, at 50 BPM', about: 'Down, up, down on every beat. 6 times round.', exercise: strumTo({ meter: 'triplets' }, 50, 'DUDDUDDUDDUD', 'C'), goal: { rounds: 6 } },
            listen(strumTo({ meter: 'triplets' }, 50, 'DUDDUDDUDDUD', 'C'), 2, 'Two bars. UkeSync checks that your strums are evenly spaced.'),
          ],
          mistakes: ['Playing long, short, short. All three are equal.', 'Going faster than you can say it.'],
          tips: ['Words help. "Pine-ap-ple, pine-ap-ple" has just the right rhythm.'],
          quiz: [
            { ask: 'Into how many parts does a triplet split the beat?', answers: ['Two', 'Three', 'Four'], right: 1, because: 'Three equal parts: 1-trip-let.' },
            { ask: 'Listen. Is the beat split in two or in three?', hear: strumTo({ meter: 'triplets' }, 60, 'DUDDUDDUDDUD', 'C'), answers: ['In two', 'In three'], right: 1, because: 'You can say 1-trip-let along with it.' },
          ],
        },
        {
          id: 'triplet-variations', title: 'Three ways to play triplets', kind: 'Strumming pattern', minutes: 8, demo: 'triplet-variations',
          goal: 'Play the same rhythm with different hand movements.',
          about: ['The sound of a triplet stays the same, but your hand can take different paths. Try all three, and keep the one that feels loosest.'],
          table: { head: ['Way', '1', 'trip', 'let'], rows: [['Down, up, down', '↓', '↑', '↓'], ['Down, down, up', '↓', '↓', '↑'], ['Up, down, up', '↑', '↓', '↑']] },
          chords: ['Am'],
          steps: ['Play down, up, down for two bars.', 'Change to down, down, up. Many players find this one the smoothest.', 'Try up, down, up. It starts on an upstroke, which feels odd at first.', 'Listen: all three should sound equally even.'],
          tasks: [
            { id: 'ddu', kind: 'drill', name: 'Down, down, up', about: 'At 50 BPM, 6 times round.', exercise: strumTo({ meter: 'triplets' }, 50, 'DDUDDUDDUDDU', 'Am'), goal: { rounds: 6 } },
            { id: 'udu', kind: 'drill', name: 'Up, down, up', about: 'At 50 BPM, 6 times round.', exercise: strumTo({ meter: 'triplets' }, 50, 'UDUUDUUDUUDU', 'Am'), goal: { rounds: 6 } },
            listen(strumTo({ meter: 'triplets' }, 55, 'DDUDDUDDUDDU', 'Am'), 2, 'Two bars, in whichever way you like best. Only the timing is checked.'),
          ],
          mistakes: ['Aiming for speed. Even spacing comes first.'],
          tips: ['Two strokes in the same direction need a quick, small lift in between.'],
          quiz: [
            { ask: 'What matters most in a triplet?', answers: ['Speed', 'Equal spacing', 'Loudness'], right: 1, because: 'Three equal parts. Speed can wait.' },
            { ask: 'What is different between the three ways?', answers: ['The direction of the strokes', 'The number of strokes', 'The tempo'], right: 0, because: 'Same rhythm, different path for your hand.' },
          ],
        },
        {
          id: 'triple-flow', title: 'Song: Ennai Vittu Uyir Ponalum', kind: 'Practice song', minutes: 9, demo: 'triple-flow',
          goal: 'Keep the triplets rolling through all the chords.',
          about: ['The chords of Ennai Vittu Uyir Ponalum, from the Tamil film Love Today. Here they get a slow, rolling pulse. Listen to the small cymbal: it plays all three parts of every beat, so you can lay your strums right on top.'],
          table: { head: ['Bar', 'Chord', 'On every beat'], rows: [['1 to 4', 'Am, G, Am, G', '↓ ↑ ↓'], ['5 to 8', 'F, C, F, C', '↓ ↑ ↓']] },
          chords: ['Am', 'G', 'F', 'C'], check: ['Am', 'G', 'F', 'C'],
          steps: ['Count four with the band.', 'Play four triplets on each chord: Am, G, Am, G, then F, C, F, C.', 'Change chords during the last "let" of the bar.', 'Go twice round.'],
          tasks: [...songTasks('Ennai Vittu Uyir Ponalum', strumTo({ meter: 'triplets', backing: 'triplets' }, 60, 'DUDDUDDUDDUD', 'Am G Am G F C F C'), 2, 'Keep every triplet even, right through the changes.'), listen(strumTo({ meter: 'triplets', backing: 'triplets' }, 60, 'DUDDUDDUDDUD', 'Am G Am G F C F C'), 1, 'Once through the eight bars, in triplets.')],
          tips: ['Too much at once? Strum only on the beats for one round, then add the rest.'],
          quiz: [
            { ask: 'How many strums are in one bar of this song?', answers: ['Four', 'Eight', 'Twelve'], right: 2, because: 'Four beats, with three strums on each.' },
            { ask: 'Which instrument plays all three parts of the beat?', answers: ['The bass', 'The small cymbal', 'The bass drum'], right: 1, because: 'Follow the cymbal, and your triplets stay even.' },
          ],
        },
      ],
    },
  ],
}
