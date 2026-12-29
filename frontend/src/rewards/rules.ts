/** What earns coins, and what keeps a streak going. */
import { DEFAULTS, ITEMS, type Slot, type Using } from './shop'

export const LESSON_COINS = 20 // the first time each lesson is finished
export const TUNING_COINS = 5 // once a day
export const PRACTICE_COINS = 10 // for each of the day's exercises
export const SET_COINS = 15 // extra for finishing all of them
const STREAK_STEP = 5 // coins per day of streak, paid on the first activity of the day
const STREAK_FULL = 7 // days until that bonus stops growing

export const streakBonus = (streak: number) => STREAK_STEP * Math.min(streak, STREAK_FULL)

export interface Rewards {
  /** Coins left to spend */
  coins: number
  /** Coins ever earned. Sets the level, so spending does not lower it. */
  earned: number
  streak: number
  best: number
  /** Last day with an activity, as YYYY-MM-DD in local time */
  lastDay: string | null
  /** Last day that tuning was paid for */
  tunedOn: string | null
  /** Lessons already paid for, so unticking and ticking one again earns nothing */
  lessons: string[]
  /** Last day with a finished exercise, and the exercises finished that day */
  practisedOn: string | null
  practised: string[]
  /** Totals that badges are given for */
  exercises: number
  sets: number
  tunings: number
  /** Items unlocked in the shop, and the one in use for each slot */
  owned: string[]
  using: Using
}

export const NOTHING_YET: Rewards = {
  coins: 0, earned: 0, streak: 0, best: 0, lastDay: null, tunedOn: null, lessons: [], practisedOn: null, practised: [],
  exercises: 0, sets: 0, tunings: 0, owned: [], using: DEFAULTS,
}

/** Each level takes 50 coins more than the one before: level 2 at 50, 3 at 150, 4 at 300. */
export function levelOf(earned: number) {
  const start = (level: number) => 25 * level * (level - 1)
  let level = 1
  while (earned >= start(level + 1)) level++
  return { level, into: earned - start(level), span: 50 * level }
}

export type Activity = { kind: 'lesson'; id: string } | { kind: 'tuning' } | { kind: 'practice'; id: string; setSize: number }

export interface Gain {
  reason: string
  coins: number
}

export function dayOf(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

const DAY = 86_400_000
// Both dates are read as UTC midnight, so clock changes cannot make a day shorter or longer
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)

/** The streak as it stands today: it survives until a whole day has been missed. */
export const currentStreak = (r: Rewards, today: string) =>
  r.lastDay && daysBetween(r.lastDay, today) <= 1 ? r.streak : 0

export const doneToday = (r: Rewards, today: string) => r.lastDay !== null && daysBetween(r.lastDay, today) <= 0

/** Ids of the exercises already finished today */
export const practisedToday = (r: Rewards, today: string) =>
  r.practisedOn && daysBetween(r.practisedOn, today) <= 0 ? r.practised : []

/** Work out what an activity earns. An activity already paid for earns nothing and changes nothing. */
export function earn(r: Rewards, activity: Activity, today: string): { rewards: Rewards; gains: Gain[] } {
  const gains: Gain[] = []
  const next = { ...r }
  if (activity.kind === 'lesson') {
    if (r.lessons.includes(activity.id)) return { rewards: r, gains }
    next.lessons = [...r.lessons, activity.id]
    gains.push({ reason: 'Lesson finished', coins: LESSON_COINS })
  } else if (activity.kind === 'practice') {
    const before = practisedToday(r, today)
    if (before.includes(activity.id)) return { rewards: r, gains }
    next.practised = [...before, activity.id]
    // If the computer clock went back, keep the later day, or the same exercises could be paid for twice
    if (!before.length) next.practisedOn = today
    next.exercises++
    gains.push({ reason: 'Exercise finished', coins: PRACTICE_COINS })
    if (next.practised.length === activity.setSize) {
      next.sets++
      gains.push({ reason: 'All of today’s practice', coins: SET_COINS })
    }
  } else {
    if (r.tunedOn && daysBetween(r.tunedOn, today) <= 0) return { rewards: r, gains }
    next.tunedOn = today
    next.tunings++
    gains.push({ reason: 'Ukulele tuned', coins: TUNING_COINS })
  }
  if (!doneToday(r, today)) {
    next.streak = currentStreak(r, today) + 1
    next.best = Math.max(r.best, next.streak)
    next.lastDay = today
    gains.push({ reason: `Day ${next.streak} of your streak`, coins: streakBonus(next.streak) })
  }
  const total = gains.reduce((sum, g) => sum + g.coins, 0)
  next.coins += total
  next.earned += total
  return { rewards: next, gains }
}

/** The last seven days, oldest first, and whether each belongs to the current streak. */
export function lastWeek(r: Rewards, today: string) {
  const streak = currentStreak(r, today)
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.parse(today) - (6 - i) * DAY).toISOString().slice(0, 10)
    const before = r.lastDay ? daysBetween(day, r.lastDay) : -1
    return { day, done: before >= 0 && before < streak }
  })
}

/** Read saved rewards, ignoring anything missing or damaged. */
export function parseRewards(text: string | null): Rewards {
  try {
    const saved = JSON.parse(text ?? '{}') ?? {}
    const count = (n: unknown) => (Number.isSafeInteger(n) && (n as number) > 0 ? (n as number) : 0)
    const names = (list: unknown) => (Array.isArray(list) ? list.filter((l): l is string => typeof l === 'string') : [])
    const day = (d: unknown) => (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) ? d : null)
    const owned = names(saved.owned)
    const inUse = (slot: Slot) =>
      ITEMS.find((i) => i.slot === slot && i.id === saved.using?.[slot] && (i.price === 0 || owned.includes(i.id)))?.id ?? DEFAULTS[slot]
    return {
      coins: count(saved.coins),
      earned: Math.max(count(saved.earned), count(saved.coins)), // saved before levels existed: all of it counts
      streak: count(saved.streak),
      best: count(saved.best),
      lastDay: day(saved.lastDay),
      tunedOn: day(saved.tunedOn),
      lessons: names(saved.lessons),
      practisedOn: day(saved.practisedOn),
      practised: names(saved.practised),
      exercises: count(saved.exercises),
      sets: count(saved.sets),
      tunings: count(saved.tunings),
      owned,
      using: { finish: inUse('finish'), sound: inUse('sound'), outfit: inUse('outfit') },
    }
  } catch {
    return NOTHING_YET
  }
}
