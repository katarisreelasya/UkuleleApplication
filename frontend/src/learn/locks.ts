/**
 * Which lessons are open. In a course each lesson opens once the one before it is finished. The first courses
 * follow on from each other. After those, the player chooses which course to unlock next with coins, and Premium
 * opens them all.
 */
import { courseItem } from '../rewards/shop'
import { COURSES, EVERY_LESSON } from './course'

/** Courses that open by finishing the one before */
export const IN_ORDER = 3

const lessonsOf = (course: number) => COURSES[course].modules.flatMap((m) => m.lessons)
const allDone = (course: number, done: string[]) => lessonsOf(course).every((l) => done.includes(l.id))
/** Which course a lesson is in, from 0, or -1 */
export const courseOf = (lesson: string) => COURSES.findIndex((_, i) => lessonsOf(i).some((l) => l.id === lesson))

export type CourseState = 'open' | 'closed' | /** Can be unlocked with coins */ 'for sale'

/** `course` counts from 0 */
export function courseState(course: number, done: string[], owned: string[]): CourseState {
  if (course < IN_ORDER) return course === 0 || allDone(course - 1, done) ? 'open' : 'closed'
  if (owned.includes(courseItem(course))) return 'open'
  if (!allDone(IN_ORDER - 1, done)) return 'closed'
  return owned.includes('premium') ? 'open' : 'for sale'
}

/** The course to finish before this one can be opened */
export const courseBefore = (course: number) => Math.min(course, IN_ORDER) - 1

/** What stands in the way of a lesson, or undefined if it is open. A finished lesson stays open, and so do the extra ones. */
export function lockOf(lesson: string, done: string[], owned: string[]): { course: number } | { lesson: (typeof EVERY_LESSON)[number] } | undefined {
  const course = courseOf(lesson)
  if (course < 0 || done.includes(lesson)) return
  if (courseState(course, done, owned) !== 'open') return { course }
  const lessons = lessonsOf(course)
  const before = lessons[lessons.findIndex((l) => l.id === lesson) - 1]
  if (before && !done.includes(before.id)) return { lesson: before }
}

/** The lesson to carry on with */
export const nextOpen = (done: string[], owned: string[]) => EVERY_LESSON.find((l) => !done.includes(l.id) && !lockOf(l.id, done, owned))
