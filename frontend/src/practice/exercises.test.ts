import { describe, expect, it } from 'vitest'
import { noteName, toSteps } from '../learn/steps'
import type { Chord, PickingPattern } from '../types'
import { COURSE_SONGS } from '../learn/course'
import { jamTune } from './jamTune'
import { builtInSong } from './builtIn'
import { DAILY, dailySet, DRILLS, favouritesDrill, MIXES, SKILLS, SWITCHES } from './exercises'
import { FILM_SONGS, higher, INDIAN_SONGS, LANGUAGES, placeOf, swaras, TRADITIONAL } from './indianSongs'
import { LENGTH, makeQuiz } from './quiz'
import { sameChord } from '../learn/master'
import { basic, BASIC_SONGS } from './basicSongs'
import { frets, melody } from './notes'
import { TAB_DRILLS, TABS } from './tabs'

// The beginner chords of ukulele_engine/shapes.py and the patterns of picking.py
const CHORDS = ['C', 'Am', 'F', 'G', 'G7', 'Dm', 'Gm', 'A', 'D', 'Em', 'C7', 'A7', 'E7'].map(
  (name): Chord => ({ name, label: name, frets: [0, 0, 0, 3], fingers: [], tip: '', beginner: true, root: name, quality: '', in_songs: true }),
)
const PATTERNS = ['steps', 'rising', 'wave', 'pinch', 'thumb'].map(
  (id): PickingPattern => ({ id, name: id, about: '', slots: Array.from({ length: 8 }, () => [0]) }),
)

it('gives every exercise its own id', () => {
  const ids = [...DRILLS, ...MIXES, ...INDIAN_SONGS, ...TAB_DRILLS.filter((d) => d.id.startsWith('tab-'))].map((d) => d.id)
  expect(new Set(ids).size).toBe(ids.length)
})

it.each(DRILLS.map((d) => [d.id, d.exercise] as const))('%s spells out four whole bars', (_, exercise) => {
  expect(toSteps(exercise, CHORDS, PATTERNS)).toHaveLength(32)
})

describe('Indian songs', () => {
  it('has some in every language', () => {
    for (const language of LANGUAGES) expect(INDIAN_SONGS.filter((s) => s.language === language).length).toBeGreaterThan(5)
  })
  it.each(INDIAN_SONGS.map((s) => [s.id, s] as const))('%s is made of whole bars and chords we have', (_, { exercise, level }) => {
    const known = [...CHORDS, { ...CHORDS[0], name: 'Gm' }]
    const steps = toSteps(exercise, known, [])
    if ('chords' in exercise) {
      expect(steps).toHaveLength(exercise.chords.length * 8)
      if (level === 'beginner') expect(exercise.chords.filter((c) => c === 'Em' || c.endsWith('7'))).toEqual([])
    } else expect(steps.length % (exercise.meter === '3/4' ? 6 : 8)).toBe(0)
  })
  it('moves the chords to the key of the recording', () => {
    expect(higher(['C', 'Am', 'F', 'G7'], 3)).toEqual(['D#', 'Cm', 'G#', 'A#7'])
    for (const s of FILM_SONGS) expect(s.up).toBeGreaterThanOrEqual(0)
  })
  it('reads swaras, with their octaves and the Sa they are sung from', () => {
    expect(swaras("S - G3 P S'", 0)).toEqual([[1, 0], null, [2, 0], [2, 3], [3, 3]])
    expect(swaras('D2. S', 3)).toEqual([[1, 0], [1, 3]])
    expect(() => swaras('X', 0)).toThrow()
    expect(() => placeOf(59)).toThrow()
  })
  it('names the notes as swaras, two to a beat', () => {
    const steps = toSteps(TRADITIONAL.find((s) => s.id === 'telugu-raravenu')!.exercise, [], [])
    expect(steps.slice(0, 9).map((s) => s.label)).toEqual(['Sa', 'Sa', 'Sa', 'Ri', 'Ga', 'Ga', 'Pa', 'Pa', 'Dha'])
  })
})

describe('favouritesDrill', () => {
  it('needs two chords to change between', () => {
    expect(favouritesDrill([])).toBeUndefined()
    expect(favouritesDrill(['C'])).toBeUndefined()
  })
  it('plays a bar of each, and two of them twice', () => {
    const names = (chords: string[]) =>
      toSteps(favouritesDrill(chords)!.exercise, CHORDS, []).filter((_, i) => i % 8 === 0).map((s) => s.label)
    expect(names(['C7', 'G', 'Dm'])).toEqual(['C7', 'G', 'Dm'])
    expect(names(['C', 'G'])).toEqual(['C', 'G', 'C', 'G'])
  })
})

it('puts tune notes where they sound right', () => {
  const heard = toSteps(basic('ode').exercise, [], []).slice(0, 64).flatMap((s) => s.notes.map((n) => noteName(n.string, n.fret)))
  expect(heard.join(' ')).toBe('A A Bb C C Bb A G F F G A A G G A A Bb C C Bb A G F F G A G F F')
})

describe('dailySet', () => {
  const days = Array.from({ length: 140 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))
  it('has one exercise for each skill, the same all day', () => {
    for (const day of days) expect(dailySet(day).map((d) => d.skill)).toEqual(Object.keys(SKILLS))
    expect(dailySet(days[3])).toEqual(dailySet(days[3]))
  })
  it('changes completely from one day to the next', () => {
    days.slice(1).forEach((day, i) => {
      const before = dailySet(days[i])
      dailySet(day).forEach((d, k) => expect(d.id).not.toBe(before[k].id))
    })
  })
  it('gets round to every exercise', () => {
    expect(new Set(days.flatMap((d) => dailySet(d).map((x) => x.id))).size).toBe(DAILY.length)
  })
})

describe('chord switching and mixing', () => {
  it('has the changes asked for', () => {
    const pairs = SWITCHES.map((p) => p.join('-').toLowerCase())
    for (const p of 'c-am a-f am-f c-g f-g am-g c-em em-am a-d d-em a-em c-dm dm-g f-gm am-dm'.split(' ')) expect(pairs).toContain(p)
  })
  it('mixes a pair in four orders', () => {
    expect(MIXES.slice(0, 4).map((d) => 'chords' in d.exercise && d.exercise.chords.join(' '))).toEqual(['C Am C', 'Am C Am', 'C Am Am', 'C C Am'])
    for (const d of MIXES) expect(toSteps(d.exercise, CHORDS, [])).toHaveLength(24)
  })
})

describe('tabs', () => {
  it('reads melodies and places on the neck', () => {
    expect(melody('C2 F#1 c1 -2 Bb1')).toEqual([[1, 0], null, [2, 2], [3, 3], null, null, [3, 1]])
    expect(frets('G0 E3*1 A2*4')).toEqual([[0, 0], null, [2, 3], [3, 2], null, null, null])
    expect(() => melody('H2')).toThrow()
    expect(() => frets('D1')).toThrow()
  })
  it('has something in every group', () => {
    for (const g of TABS) expect(g.drills.length).toBeGreaterThan(4)
  })
  it.each(TAB_DRILLS.filter((d) => d.id.startsWith('tab-')).map((d) => [d.id, d.exercise] as const))('%s is made of whole bars within reach', (_, exercise) => {
    if (exercise.kind !== 'tune') throw new Error('Not a tune')
    expect(exercise.notes.length % (exercise.meter === '3/4' ? 6 : 8)).toBe(0)
    for (const n of exercise.notes) if (n) expect(n[1]).toBeLessThanOrEqual(8)
  })
})

describe('the chord quiz', () => {
  const chords = [['C', 0, 0, 0, 3], ['Am', 2, 0, 0, 0], ['F', 2, 0, 1, 0], ['G', 0, 2, 3, 2], ['Am7', 0, 0, 0, 0], ['Dm', 2, 2, 1, 0]].map(
    ([name, ...frets]) => ({ ...CHORDS[0], name: String(name), label: String(name), frets: frets as number[], beginner: name !== 'Am7' }))
  it('asks ten questions with one right answer each', () => {
    for (let i = 0; i < 30; i++) {
      const quiz = makeQuiz('mixed', 'all', chords)
      expect(quiz).toHaveLength(LENGTH)
      expect(new Set(quiz.map((q) => q.kind)).size).toBe(3)
      for (const { chord, options } of quiz) {
        expect(options).toHaveLength(4)
        expect(options.filter((o) => sameChord(o.frets, chord.frets))).toEqual([chord])
      }
    }
  })
  it('keeps to the first chords when asked', () => {
    expect(makeQuiz('name', 'easy', chords).every((q) => q.chord.beginner)).toBe(true)
  })
})

it.each(BASIC_SONGS.map((s) => [s.id, s.exercise] as const))('%s has a chord we know under every bar', (_, exercise) => {
  if (exercise.kind !== 'tune') throw new Error('Not a tune')
  expect(exercise.harmony).toHaveLength(exercise.notes.length / (exercise.meter === '3/4' ? 6 : 8))
  const known = [...CHORDS, ...['Gm', 'A#', 'D7'].map((name) => ({ ...CHORDS[0], name }))]
  expect(toSteps(exercise, known, []).every((s) => s.under)).toBe(true)
})

it('makes a tune out of the held chords for every song that is only chords', () => {
  for (const entry of COURSE_SONGS) {
    const song = builtInSong(entry.id)!
    if (song.exercise.kind === 'tune' || 'from' in song) continue
    const known = [...new Set('chords' in song.exercise ? song.exercise.chords : [])].map((name) => ({ ...CHORDS[0], name }))
    const tune = jamTune(song.exercise, known)
    expect(tune, entry.id).toBeDefined()
    expect(tune!.notes).toHaveLength(tune!.harmony!.length * ((tune!.meter ?? '4/4') === '4/4' ? 8 : 6))
  }
})
