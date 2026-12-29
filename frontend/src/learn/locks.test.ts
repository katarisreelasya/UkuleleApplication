import { expect, it } from 'vitest'
import { merge, NOTHING_YET } from '../rewards/rules'
import { buyCourse, COURSE_PRICE, courseItem } from '../rewards/shop'
import { CLASSES } from './classes'
import { COURSES } from './course'
import { courseState, lockOf, nextOpen } from './locks'

const ids = COURSES.map((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id)))
const upTo = (courses: number) => ids.slice(0, courses).flat()

it('opens one lesson at a time', () => {
  expect(lockOf(ids[0][0], [], [])).toBeUndefined()
  expect(lockOf(ids[0][1], [], [])).toMatchObject({ lesson: { id: ids[0][0] } })
  expect(lockOf(ids[0][1], [ids[0][0]], [])).toBeUndefined()
  expect(lockOf(ids[0][2], [ids[0][0]], [])).toBeDefined()
  expect(nextOpen([ids[0][0]], [])?.id).toBe(ids[0][1])
})
it('keeps finished lessons and the extra ones open', () => {
  expect(lockOf(ids[3][4], [ids[3][4]], [])).toBeUndefined()
  for (const l of CLASSES.flatMap((c) => c.lessons)) expect(lockOf(l.id, [], [])).toBeUndefined()
})
it('opens the first two courses in turn', () => {
  expect([0, 1, 2, 3, 4, 5].map((c) => courseState(c, [], []))).toEqual(['open', 'closed', 'closed', 'closed', 'closed', 'closed'])
  expect(courseState(1, upTo(1), [])).toBe('open')
  expect(courseState(2, upTo(1), [])).toBe('closed')
  expect(lockOf(ids[1][0], upTo(1).slice(1), [])).toEqual({ course: 1 })
})
it('sells any of the others after the second', () => {
  expect([2, 3, 4, 5].map((c) => courseState(c, upTo(2), []))).toEqual(['for sale', 'for sale', 'for sale', 'for sale'])
  expect(courseState(2, upTo(2), [courseItem(2)])).toBe('open')
  expect(courseState(3, upTo(2), [courseItem(2)])).toBe('for sale')
  expect(nextOpen(upTo(2), [courseItem(5)])?.id).toBe(ids[5][0])
})
it('takes the coins once, and remembers it when browsers are put together', () => {
  const rich = { ...NOTHING_YET, coins: COURSE_PRICE + 10, earned: COURSE_PRICE + 10 }
  const bought = buyCourse(rich, 4)
  expect(bought).toMatchObject({ coins: 10, owned: [courseItem(4)] })
  expect(buyCourse(bought, 4)).toBe(bought)
  expect(buyCourse({ ...rich, coins: COURSE_PRICE - 1 }, 4).owned).toEqual([])
  expect(merge(rich, bought)).toMatchObject({ coins: 10, owned: [courseItem(4)] })
})
it('opens the later courses with Premium, once the second is finished', () => {
  expect(courseState(4, upTo(2), ['premium'])).toBe('open')
  expect(courseState(4, upTo(1), ['premium'])).toBe('closed')
})
