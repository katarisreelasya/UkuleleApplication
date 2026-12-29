/** The four progress bars on the profile. Each is worked out from what has been done, so none can drift. */
import type { IconName } from '../components/Icon'
import { CLASSES } from '../learn/classes'
import { COURSE_LESSONS } from '../learn/course'
import type { Rewards } from './rules'

const CHORD_CLASSES = ['First chords', 'Go further']
const chordLessons = [
  ...CLASSES.filter((c) => CHORD_CLASSES.includes(c.title)).flatMap((c) => c.lessons),
  ...COURSE_LESSONS.filter((l) => l.chords),
].map((l) => l.id)

export interface SkillBar {
  name: string
  how: string
  icon: IconName
  colour: string
  points: (r: Rewards) => number
}

export const SKILL_BARS: SkillBar[] = [
  {
    name: 'Chords', how: 'Chord lessons and chord-change exercises', icon: 'chords', colour: 'var(--color-blush)',
    points: (r) => r.changes + r.lessons.filter((id) => chordLessons.includes(id)).length,
  },
  {
    name: 'Skills', how: 'Other lessons and exercises, and tuning up', icon: 'pick', colour: 'var(--color-mauve)',
    points: (r) => r.exercises - r.changes + r.tunings + r.lessons.filter((id) => !chordLessons.includes(id)).length,
  },
  { name: 'Songs', how: 'Minutes played along with songs', icon: 'songs', colour: 'var(--color-sky)', points: (r) => r.songMinutes },
  { name: 'Routine', how: 'Days you played', icon: 'calendar', colour: '#a9c6ff', points: (r) => r.days.length },
]

/** The first level takes 2 points, and each one after that takes 1 more. Every level passed is a star. */
export function skillLevel(points: number) {
  let level = 1
  let into = Math.max(0, points)
  while (into >= level + 1) into -= ++level
  return { level, stars: level - 1, into, span: level + 1 }
}

const TITLES: [level: number, title: string][] = [[10, 'Maestro'], [7, 'Soloist'], [4, 'Fingerpicker'], [2, 'Strummer'], [1, 'Beginner']]
export const titleOf = (level: number) => TITLES.find(([from]) => level >= from)![1]
