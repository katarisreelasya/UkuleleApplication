import { isCourse } from './shop'
import type { IconName } from '../components/Icon'
import { ALL_LESSONS, CLASSES } from '../learn/classes'
import { COURSES, EVERY_LESSON } from '../learn/course'
import type { Rewards } from './rules'

export interface Badge {
  id: string
  name: string
  how: string
  icon: IconName
  need: number
  /** How far along. Only ever grows, so a badge once earned is kept. */
  have: (r: Rewards) => number
}

const lessonsOf = (ids: string[]) => (r: Rewards) => ids.filter((id) => r.lessons.includes(id)).length
const extra = ALL_LESSONS.map((l) => l.id)
const modules = COURSES.flatMap((c) => c.modules)
const picking = CLASSES.find((c) => c.title === 'Fingerpicking')!.lessons.map((l) => l.id)

export const BADGES: Badge[] = [
  { id: 'first-lesson', name: 'First steps', how: 'Finish a lesson', icon: 'learn', need: 1, have: lessonsOf(EVERY_LESSON.map((l) => l.id)) },
  ...modules.map((m): Badge => ({
    id: `module-${m.id}`, name: m.badge, how: `Finish “${m.title}”`, icon: 'learn', need: m.lessons.length, have: lessonsOf(m.lessons.map((l) => l.id)),
  })),
  { id: 'picker', name: 'Fingerpicker', how: 'Finish the Fingerpicking class', icon: 'pick', need: picking.length, have: lessonsOf(picking) },
  { id: 'graduate', name: 'Graduate', how: `Finish all ${extra.length} extra lessons`, icon: 'learn', need: extra.length, have: lessonsOf(extra) },
  { id: 'warmed-up', name: 'Warmed up', how: 'Finish a practice exercise', icon: 'practice', need: 1, have: (r) => r.exercises },
  { id: 'full-set', name: 'Full set', how: 'Finish all four exercises in one day', icon: 'practice', need: 1, have: (r) => r.sets },
  { id: 'steady-hands', name: 'Steady hands', how: 'Finish 50 practice exercises', icon: 'practice', need: 50, have: (r) => r.exercises },
  { id: 'good-ear', name: 'Good ear', how: 'Tune all four strings', icon: 'tuner', need: 1, have: (r) => r.tunings },
  { id: 'golden-ear', name: 'Golden ear', how: 'Tune up on 10 days', icon: 'tuner', need: 10, have: (r) => r.tunings },
  { id: 'streak-3', name: 'On a roll', how: 'Reach a 3-day streak', icon: 'flame', need: 3, have: (r) => r.best },
  { id: 'streak-7', name: 'One whole week', how: 'Reach a 7-day streak', icon: 'flame', need: 7, have: (r) => r.best },
  { id: 'streak-30', name: 'Unstoppable', how: 'Reach a 30-day streak', icon: 'flame', need: 30, have: (r) => r.best },
  { id: 'collector', name: 'Collector', how: 'Unlock 5 things in the shop', icon: 'songs', need: 5, have: (r) => r.owned.filter((id) => !isCourse(id)).length },
]

export const hasBadge = (r: Rewards, badge: Badge) => badge.have(r) >= badge.need

export const newBadges = (before: Rewards, after: Rewards) => BADGES.filter((b) => !hasBadge(before, b) && hasBadge(after, b))
