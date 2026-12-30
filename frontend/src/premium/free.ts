/** What can be played without Premium. The free songs are whole, and as good as the others. */
import { COURSE_SONGS } from '../learn/course'
import { courseOf, IN_ORDER } from '../learn/locks'
import { BASIC_SONGS } from '../practice/basicSongs'
import { DRILLS, mixesOf, MIXES, SWITCHES } from '../practice/exercises'
import { INDIAN_SONGS } from '../practice/indianSongs'
import { CLASSICS, TAB_DRILLS } from '../practice/tabs'

const FREE_INDIAN = [
  'telugu-samba-sivayanave', 'telugu-uppenantha', 'telugu-life-of-ram', 'telugu-o-cheliya',
  'hindi-raghupati-raghav', 'hindi-raabta', 'hindi-papa-kehte-hain', 'hindi-give-me-some-sunshine',
  'tamil-nila-nila', 'tamil-vara-veena', 'tamil-mundhinam-parthene', 'tamil-yaen-ennai-pirindhaai',
]
/** How many chords of Chord Focus, pairs to switch between and pairs to mix are free */
export const FREE_FOCUS = 8
export const FREE_MIXES = 1
const FREE_SWITCHES = 4
const FREE_STRUMS = 3
// One or two to start each group of tabs, besides its free songs
const FREE_TABS = ['tab-open-strings', 'tab-first-frets', 'tab-spider-1234', 'tab-c-major', 'tab-fur-elise', 'steps']

/** The library has 13 kinds of chord on each of 12 notes. The major, minor and seventh ones, which most songs use, are free. */
const FREE_KINDS = ['', 'm', '7']
export const isFreeChord = (chord: { quality: string }) => FREE_KINDS.includes(chord.quality)
export const FREE_CHORDS = 12 * FREE_KINDS.length
export const ALL_CHORDS = 12 * 13

const songIds = [...BASIC_SONGS, ...INDIAN_SONGS, ...COURSE_SONGS, ...CLASSICS].map((s) => s.id)
const drillIds = [...new Set([...DRILLS, ...MIXES, ...TAB_DRILLS].map((d) => d.id))]
const first = (skill: string, count: number) => DRILLS.filter((d) => d.skill === skill).slice(0, count)

const FREE = new Set([
  ...BASIC_SONGS.map((s) => s.id),
  ...FREE_INDIAN,
  ...COURSE_SONGS.map((s) => s.id).filter((id) => courseOf(id) < IN_ORDER),
  ...[
    ...first('changes', FREE_SWITCHES), ...first('strumming', FREE_STRUMS), ...SWITCHES.slice(0, FREE_MIXES).flatMap(([a, b]) => mixesOf(a, b)),
  ].map((d) => d.id),
  ...FREE_TABS,
])

export const isFree = (id: string) => FREE.has(id)
export const COUNTS = {
  songs: songIds.length, freeSongs: songIds.filter(isFree).length,
  drills: drillIds.length, freeDrills: drillIds.filter(isFree).length,
}

/** The ones that can be played come first */
export const openFirst = <T extends { id: string }>(items: T[], canPlay: (id: string) => boolean) => [...items].sort((a, b) => Number(canPlay(b.id)) - Number(canPlay(a.id)))
