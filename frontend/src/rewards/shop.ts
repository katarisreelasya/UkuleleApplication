/** What coins can unlock: things for fun, and the later courses */
import type { Rewards } from './rules'

export type Slot = 'finish' | 'sound' | 'outfit'

export interface Item {
  id: string
  slot: Slot
  name: string
  /** Free items belong to everyone */
  price: number
}

export const ITEMS: Item[] = [
  { id: 'slate', slot: 'finish', name: 'Mahogany', price: 0 },
  { id: 'koa', slot: 'finish', name: 'Koa wood', price: 60 },
  { id: 'rose', slot: 'finish', name: 'Rose', price: 100 },
  { id: 'ocean', slot: 'finish', name: 'Ocean', price: 150 },
  { id: 'gold', slot: 'finish', name: 'Midnight gold', price: 300 },

  { id: 'classic', slot: 'sound', name: 'Classic', price: 0 },
  { id: 'mellow', slot: 'sound', name: 'Mellow', price: 80 },
  { id: 'bright', slot: 'sound', name: 'Bright', price: 120 },
  { id: 'music-box', slot: 'sound', name: 'Music box', price: 200 },

  { id: 'plain', slot: 'outfit', name: 'Nothing extra', price: 0 },
  { id: 'bow', slot: 'outfit', name: 'Bow tie', price: 40 },
  { id: 'shades', slot: 'outfit', name: 'Sunglasses', price: 80 },
  { id: 'hat', slot: 'outfit', name: 'Straw hat', price: 150 },
  { id: 'crown', slot: 'outfit', name: 'Crown', price: 400 },
]

export type Using = Record<Slot, string>

export const DEFAULTS: Using = { finish: 'slate', sound: 'classic', outfit: 'plain' }

/** Colours of the neck and headstock, as CSS variables that the drawings read */
export const FINISHES: Record<string, React.CSSProperties> = Object.fromEntries(
  Object.entries({
    //      board      grain      frets      nut        head       shine
    slate: ['#3d1722', '#5a2831', '#e0b45c', '#fff0d0', '#8a3a26', '#ffb84d'],
    koa: ['#5b3620', '#7d5133', '#d8b98a', '#f4e6cc', '#9a5b30', '#d08f55'],
    rose: ['#6b3d60', '#87557b', '#e2cad8', '#fbeef5', '#a2688f', '#e2b6d2'],
    ocean: ['#145263', '#22707f', '#9fd8dc', '#eafafa', '#1f7f8f', '#7fd0d4'],
    gold: ['#17171f', '#2c2b36', '#d9a93c', '#f3d27a', '#262531', '#d9a93c'],
  }).map(([id, colours]) => [
    id,
    Object.fromEntries(['board', 'grain', 'fret', 'nut', 'head', 'shine'].map((part, i) => [`--uke-${part}`, colours[i]])),
  ]),
)

export const owns = (r: Rewards, item: Item) => item.price === 0 || r.owned.includes(item.id)

/** Unlock an item and put it to use. Changes nothing if it is owned already or costs too much. */
export function buy(r: Rewards, item: Item): Rewards {
  if (owns(r, item) || r.coins < item.price) return r
  return { ...r, coins: r.coins - item.price, owned: [...r.owned, item.id], using: { ...r.using, [item.slot]: item.id } }
}

export const use = (r: Rewards, item: Item): Rewards =>
  owns(r, item) ? { ...r, using: { ...r.using, [item.slot]: item.id } } : r

/** For each course after the ones that follow on from each other */
export const COURSE_PRICE = 300
/** How a course is listed among the things owned. Courses count from 0 here, and from 1 on screen. */
export const courseItem = (course: number) => `course-${course + 1}`
export const isCourse = (item: string) => item.startsWith('course-')

/** Changes nothing if it is owned already or costs too much */
export function buyCourse(r: Rewards, course: number): Rewards {
  if (r.owned.includes(courseItem(course)) || r.coins < COURSE_PRICE) return r
  return { ...r, coins: r.coins - COURSE_PRICE, owned: [...r.owned, courseItem(course)] }
}
