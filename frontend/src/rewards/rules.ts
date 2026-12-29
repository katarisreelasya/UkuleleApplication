/** What earns coins, and what keeps a streak going. */
import { COURSE_PRICE, DEFAULTS, isCourse, ITEMS, type Slot, type Using } from './shop'

export const LESSON_COINS = 20 // the first time each lesson is finished
export const TUNING_COINS = 5 // once a day
export const PRACTICE_COINS = 10 // for each of the day's exercises
export const SET_COINS = 15 // extra for finishing all of them
export const PLAY_COINS = 10 // once a day, for a minute of playing along with songs or lessons
export const TIME_STEP = 5 // minutes in UkeSync that are paid for together
export const TIME_COINS = 5 // for each of those
export const TIME_LIMIT = 60 // minutes a day that are paid for
const STREAK_STEP = 5 // coins per day of streak, paid on the first activity of the day
const STREAK_FULL = 7 // days until that bonus stops growing

export const NAME_LENGTH = 30

export const streakBonus = (streak: number) => STREAK_STEP * Math.min(streak, STREAK_FULL)

export interface Rewards {
  /** What the player calls themself */
  name: string
  /** Every day with an activity, as YYYY-MM-DD in local time, oldest first. The next three are worked out from it. */
  days: string[]
  /** Coins left to spend */
  coins: number
  /** Coins ever earned. Sets the level, so spending does not lower it. */
  earned: number
  streak: number
  best: number
  /** Last day with an activity */
  lastDay: string | null
  /** Last day that tuning was paid for */
  tunedOn: string | null
  /** Last day that playing along was paid for */
  playedOn: string | null
  /** Last day that time in UkeSync was counted, and its whole minutes, up to TIME_LIMIT */
  timeOn: string | null
  timeMinutes: number
  /** Lessons already paid for, so unticking and ticking one again earns nothing */
  lessons: string[]
  /** Last day with a finished exercise, and the exercises finished that day */
  practisedOn: string | null
  practised: string[]
  /** Names of the chords marked with a heart, and ids of the songs */
  favourites: string[]
  favouriteSongs: string[]
  /** Stars from 1 to 5 for each song that has been rated, by id */
  songRatings: Record<string, number>
  /** Totals that badges are given for */
  exercises: number
  /** How many of those were chord changes */
  changes: number
  /** Whole minutes played along with songs */
  songMinutes: number
  /** Days with all of the day's exercises finished */
  fullDays: string[]
  sets: number
  tunings: number
  /** Items unlocked in the shop, and the one in use for each slot */
  owned: string[]
  using: Using
}

export const NOTHING_YET: Rewards = {
  name: '', days: [], coins: 0, earned: 0, streak: 0, best: 0, lastDay: null, tunedOn: null, playedOn: null, timeOn: null, timeMinutes: 0, lessons: [],
  practisedOn: null, practised: [], favourites: [], favouriteSongs: [], songRatings: {}, exercises: 0, changes: 0, songMinutes: 0, fullDays: [], sets: 0, tunings: 0, owned: [], using: DEFAULTS,
}

/** Each level takes 50 coins more than the one before: level 2 at 50, 3 at 150, 4 at 300. */
export function levelOf(earned: number) {
  const start = (level: number) => 25 * level * (level - 1)
  let level = 1
  while (earned >= start(level + 1)) level++
  return { level, into: earned - start(level), span: 50 * level }
}

export type Activity =
  | { kind: 'lesson'; id: string }
  | { kind: 'tuning' }
  | { kind: 'practice'; id: string; setSize: number; changes?: boolean }
  /** One minute of playing along */
  | { kind: 'play'; song: boolean }
  /** One minute with UkeSync open and in use */
  | { kind: 'time' }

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

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10)

/** Length of the run of days that ends on each day. Expects them sorted. */
function runs(days: string[]): number[] {
  const lengths: number[] = []
  days.forEach((day, i) => lengths.push(i && daysBetween(days[i - 1], day) === 1 ? lengths[i - 1] + 1 : 1))
  return lengths
}
export const longestRun = (days: string[]) => Math.max(0, ...runs(days))

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])]

/** Bring the streak in line with the days it is made of */
function settle(r: Rewards): Rewards {
  const days = [...r.days].sort()
  return { ...r, days, lastDay: days.at(-1) ?? null, streak: runs(days).at(-1) ?? 0, best: Math.max(r.best, longestRun(days)) }
}

/** The streak as it stands today: it survives until a whole day has been missed. */
export const currentStreak = (r: Rewards, today: string) =>
  r.lastDay && daysBetween(r.lastDay, today) <= 1 ? r.streak : 0

export const doneToday = (r: Rewards, today: string) => r.lastDay !== null && daysBetween(r.lastDay, today) <= 0

/** Ids of the exercises already finished today */
export const practisedToday = (r: Rewards, today: string) =>
  r.practisedOn && daysBetween(r.practisedOn, today) <= 0 ? r.practised : []

/** Minutes in UkeSync counted so far today */
export const minutesToday = (r: Rewards, today: string) => (r.timeOn && daysBetween(r.timeOn, today) <= 0 ? r.timeMinutes : 0)

/** Work out what an activity earns. An activity already paid for earns nothing and changes nothing. */
export function earn(r: Rewards, activity: Activity, today: string): { rewards: Rewards; gains: Gain[] } {
  const gains: Gain[] = []
  const next = { ...r }
  if (activity.kind === 'time') {
    const minutes = minutesToday(r, today) + 1
    if (minutes > TIME_LIMIT) return { rewards: r, gains }
    if (minutes === 1) next.timeOn = today
    next.timeMinutes = minutes
    if (minutes % TIME_STEP === 0) {
      gains.push({ reason: `${minutes} minutes in UkeSync today`, coins: TIME_COINS })
      next.coins += TIME_COINS
      next.earned += TIME_COINS
    }
    return { rewards: next, gains } // being here is not playing, so it does not count for the streak
  }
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
    if (activity.changes) next.changes++
    gains.push({ reason: 'Exercise finished', coins: PRACTICE_COINS })
    if (next.practised.length === activity.setSize) {
      next.sets++
      next.fullDays = union(r.fullDays, [next.practisedOn ?? today])
      gains.push({ reason: 'All of today’s practice', coins: SET_COINS })
    }
  } else if (activity.kind === 'play') {
    const paid = r.playedOn && daysBetween(r.playedOn, today) <= 0
    if (paid && !activity.song) return { rewards: r, gains }
    if (activity.song) next.songMinutes++
    if (!paid) {
      next.playedOn = today
      gains.push({ reason: 'Played for a minute', coins: PLAY_COINS })
    }
  } else {
    if (r.tunedOn && daysBetween(r.tunedOn, today) <= 0) return { rewards: r, gains }
    next.tunedOn = today
    next.tunings++
    gains.push({ reason: 'Ukulele tuned', coins: TUNING_COINS })
  }
  if (!doneToday(r, today)) {
    Object.assign(next, settle({ ...next, days: [...r.days, today] }))
    gains.push({ reason: `Day ${next.streak} of your streak`, coins: streakBonus(next.streak) })
  }
  const total = gains.reduce((sum, g) => sum + g.coins, 0)
  next.coins += total
  next.earned += total
  return { rewards: next, gains }
}

const sunday = (day: string) => addDays(day, -new Date(day).getUTCDay())

/** Weeks in a row with at least one active day. This week still has time, so it cannot break the run yet. */
export function weeksInARow(r: Rewards, today: string): number {
  const weeks = new Set(r.days.map(sunday))
  let week = sunday(today)
  if (!weeks.has(week)) week = addDays(week, -7)
  let count = 0
  while (weeks.has(week)) {
    count++
    week = addDays(week, -7)
  }
  return count
}

/** The whole weeks, Sunday first, that cover the month of this day */
export function monthWeeks(day: string): string[][] {
  const month = day.slice(0, 7)
  const weeks: string[][] = []
  for (let start = sunday(`${month}-01`); !weeks.length || start.slice(0, 7) === month; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)))
  }
  return weeks
}

const later = (a: string | null, b: string | null) => ((a ?? '') >= (b ?? '') ? a : b)

/**
 * Put together what two browsers have saved, losing nothing from either.
 * For choices, such as the name, the first one wins.
 */
export function merge(a: Rewards, b: Rewards): Rewards {
  const most = (key: 'earned' | 'best' | 'exercises' | 'changes' | 'songMinutes' | 'sets' | 'tunings') => Math.max(a[key], b[key])
  const owned = union(a.owned, b.owned)
  const earned = most('earned')
  const spent = ITEMS.filter((i) => owned.includes(i.id)).reduce((sum, i) => sum + i.price, 0) + owned.filter(isCourse).length * COURSE_PRICE
  const practisedOn = later(a.practisedOn, b.practisedOn)
  const timeOn = later(a.timeOn, b.timeOn)
  return settle({
    name: a.name || b.name,
    days: union(a.days, b.days),
    coins: Math.max(0, earned - spent),
    earned,
    streak: 0,
    best: most('best'),
    lastDay: null,
    tunedOn: later(a.tunedOn, b.tunedOn),
    playedOn: later(a.playedOn, b.playedOn),
    timeOn,
    timeMinutes: Math.max(...[a, b].map((r) => (r.timeOn === timeOn ? r.timeMinutes : 0))),
    lessons: union(a.lessons, b.lessons),
    practisedOn,
    practised: union(a.practisedOn === practisedOn ? a.practised : [], b.practisedOn === practisedOn ? b.practised : []),
    favourites: a.favourites,
    favouriteSongs: a.favouriteSongs,
    songRatings: a.songRatings,
    exercises: most('exercises'),
    changes: most('changes'),
    songMinutes: most('songMinutes'),
    fullDays: union(a.fullDays, b.fullDays).sort(),
    sets: most('sets'),
    tunings: most('tunings'),
    owned,
    using: a.using,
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
    const dates = (list: unknown) => names(list).filter(day).sort()
    // Saved before every day was kept: the streak and its last day say which ones there were
    const lastDay = day(saved.lastDay)
    const days = Array.isArray(saved.days) ? dates(saved.days)
      : lastDay ? Array.from({ length: Math.min(Math.max(1, count(saved.streak)), 3660) }, (_, i) => addDays(lastDay, -i)) : []
    return settle({
      name: typeof saved.name === 'string' ? saved.name.slice(0, NAME_LENGTH) : '',
      days,
      coins: count(saved.coins),
      earned: Math.max(count(saved.earned), count(saved.coins)), // saved before levels existed: all of it counts
      streak: 0,
      best: count(saved.best),
      lastDay,
      tunedOn: day(saved.tunedOn),
      playedOn: day(saved.playedOn),
      timeOn: day(saved.timeOn),
      timeMinutes: Math.min(TIME_LIMIT, count(saved.timeMinutes)),
      lessons: names(saved.lessons),
      practisedOn: day(saved.practisedOn),
      practised: names(saved.practised),
      favourites: names(saved.favourites),
      favouriteSongs: names(saved.favouriteSongs),
      songRatings: Object.fromEntries(
        Object.entries(saved.songRatings ?? {}).filter((r): r is [string, number] => [1, 2, 3, 4, 5].includes(r[1] as number)),
      ),
      exercises: count(saved.exercises),
      changes: count(saved.changes),
      songMinutes: count(saved.songMinutes),
      fullDays: dates(saved.fullDays),
      sets: count(saved.sets),
      tunings: count(saved.tunings),
      owned,
      using: { finish: inUse('finish'), sound: inUse('sound'), outfit: inUse('outfit') },
    })
  } catch {
    return NOTHING_YET
  }
}
