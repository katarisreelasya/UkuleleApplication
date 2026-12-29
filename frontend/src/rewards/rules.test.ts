import { describe, expect, it } from 'vitest'
import { currentStreak, dayOf, doneToday, earn, merge, monthWeeks, NOTHING_YET, parseRewards, practisedToday, weeksInARow, type Rewards } from './rules'
import { buy, ITEMS } from './shop'
import { skillLevel } from './skills'

const tune = (r: Rewards, day: string) => earn(r, { kind: 'tuning' }, day).rewards
const lesson = (r: Rewards, id: string, day: string) => earn(r, { kind: 'lesson', id }, day).rewards

describe('coins', () => {
  it('pays for the activity and the first day', () => {
    const { rewards, gains } = earn(NOTHING_YET, { kind: 'lesson', id: 'a' }, '2027-01-01')
    expect(gains.map((g) => g.coins)).toEqual([20, 5])
    expect(rewards).toMatchObject({ coins: 25, streak: 1, best: 1, lastDay: '2027-01-01' })
  })
  it('pays the streak bonus once a day', () => {
    const r = lesson(lesson(NOTHING_YET, 'a', '2027-01-01'), 'b', '2027-01-01')
    expect(r).toMatchObject({ coins: 45, streak: 1 })
  })
  it('pays for a lesson once ever, and that repeat does not count as a day', () => {
    const r = lesson(NOTHING_YET, 'a', '2027-01-01')
    expect(lesson(r, 'a', '2027-01-02')).toBe(r)
  })
  it('pays for tuning once a day', () => {
    const r = tune(NOTHING_YET, '2027-01-01')
    expect(tune(r, '2027-01-01')).toBe(r)
    expect(tune(r, '2027-01-02').coins).toBe(r.coins + 5 + 10)
  })
  it('stops growing the bonus after a week', () => {
    let r = NOTHING_YET
    const paid = Array.from({ length: 9 }, (_, i) => {
      const before = r.coins
      r = tune(r, `2027-01-0${i + 1}`)
      return r.coins - before - 5
    })
    expect(paid).toEqual([5, 10, 15, 20, 25, 30, 35, 35, 35])
  })
})

describe('practice', () => {
  const finish = (r: Rewards, id: string, day: string) => earn(r, { kind: 'practice', id, setSize: 2 }, day)
  const one = finish(NOTHING_YET, 'a', '2027-01-01').rewards
  it('pays for each exercise, and extra for the whole set', () => {
    expect(one).toMatchObject({ coins: 15, streak: 1 })
    const both = finish(one, 'b', '2027-01-01')
    expect(both.gains.map((g) => g.coins)).toEqual([10, 15])
    expect(both.rewards.coins).toBe(40)
  })
  it('pays for an exercise once a day', () => {
    expect(finish(one, 'a', '2027-01-01').rewards).toBe(one)
    const tomorrow = finish(one, 'a', '2027-01-02').rewards
    expect(tomorrow.coins).toBe(15 + 10 + 10)
    expect(practisedToday(tomorrow, '2027-01-02')).toEqual(['a'])
  })
  it('does not pay twice if the computer clock goes back', () => {
    expect(finish(one, 'a', '2026-12-30').rewards).toBe(one)
  })
  it('starts empty the next day', () => expect(practisedToday(one, '2027-01-02')).toEqual([]))
  it('keeps coins saved before practice existed', () => {
    expect(parseRewards('{"coins":45,"streak":3,"lastDay":"2027-01-01"}')).toMatchObject({ coins: 45, streak: 3, practised: [] })
  })
})

describe('streak', () => {
  const two = tune(tune(NOTHING_YET, '2026-12-31'), '2027-01-01')
  it('runs across a new year', () => expect(two.streak).toBe(2))
  it('waits through the next day, then ends', () => {
    expect(currentStreak(two, '2027-01-02')).toBe(2)
    expect(doneToday(two, '2027-01-02')).toBe(false)
    expect(currentStreak(two, '2027-01-03')).toBe(0)
  })
  it('starts again at one but keeps the best', () => {
    expect(tune(two, '2027-01-05')).toMatchObject({ streak: 1, best: 2 })
  })
  it('counts days, not hours, when the clocks change', () => {
    expect(tune(tune(NOTHING_YET, '2027-03-27'), '2027-03-28').streak).toBe(2)
    expect(tune(tune(NOTHING_YET, '2027-10-31'), '2027-11-01').streak).toBe(2)
  })
  it('neither pays nor breaks if the computer clock goes back', () => {
    expect(tune(two, '2026-12-30')).toBe(two)
    expect(currentStreak(two, '2026-12-30')).toBe(2)
  })
  it('uses the local date', () => {
    expect(dayOf(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
    expect(dayOf(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05')
  })
  it('remembers every day played', () => {
    const r = tune(two, '2027-01-05')
    expect(r.days).toEqual(['2026-12-31', '2027-01-01', '2027-01-05'])
    expect(parseRewards('{"streak":3,"best":9,"lastDay":"2027-01-02"}')).toMatchObject({
      days: ['2026-12-31', '2027-01-01', '2027-01-02'], streak: 3, best: 9,
    })
  })
})

describe('playing along', () => {
  const play = (r: Rewards, day: string, song = true) => earn(r, { kind: 'play', song }, day)
  it('counts as a day and pays once a day, while song minutes keep adding up', () => {
    const first = play(NOTHING_YET, '2027-01-01')
    expect(first.gains.map((g) => g.coins)).toEqual([10, 5])
    const second = play(first.rewards, '2027-01-01')
    expect(second.gains).toEqual([])
    expect(second.rewards).toMatchObject({ songMinutes: 2, coins: 15, streak: 1 })
    expect(play(second.rewards, '2027-01-02').rewards).toMatchObject({ songMinutes: 3, streak: 2 })
  })
  it('counts a lesson played again', () => {
    const r = lesson(NOTHING_YET, 'a', '2027-01-01')
    expect(play(r, '2027-01-02', false).rewards).toMatchObject({ streak: 2, songMinutes: 0 })
  })
})

describe('calendar', () => {
  it('covers the month in whole weeks from Sunday', () => {
    const weeks = monthWeeks('2026-12-29')
    expect(weeks).toHaveLength(5)
    expect([weeks[0][0], weeks[4][6]]).toEqual(['2026-11-29', '2027-01-02'])
    expect(monthWeeks('2026-02-10')).toHaveLength(4) // starts on a Sunday, 28 days
  })
  it('counts weeks in a row, giving this week until it ends', () => {
    const r = ['2026-12-12', '2026-12-13', '2026-12-26'].reduce(tune, NOTHING_YET)
    expect(weeksInARow(r, '2026-12-26')).toBe(3)
    expect(weeksInARow(r, '2026-12-29')).toBe(3)
    expect(weeksInARow(r, '2027-01-03')).toBe(0)
  })
  it('keeps the days with a full set', () => {
    const r = ['a', 'b'].reduce((r, id) => earn(r, { kind: 'practice', id, setSize: 2 }, '2027-01-01').rewards, NOTHING_YET)
    expect(r.fullDays).toEqual(['2027-01-01'])
  })
})

describe('two browsers', () => {
  const monday = tune(NOTHING_YET, '2027-01-04')
  it('joins the days into one streak', () => {
    const both = merge(monday, tune(NOTHING_YET, '2027-01-05'))
    expect(both).toMatchObject({ streak: 2, best: 2, lastDay: '2027-01-05' })
  })
  it('changes nothing when both are the same, or one is new', () => {
    expect(merge(monday, monday)).toEqual(monday)
    expect(merge(monday, NOTHING_YET)).toEqual(monday)
    expect(merge(NOTHING_YET, monday)).toEqual(monday)
  })
  it('pays for every five minutes, up to an hour a day, without counting it for the streak', () => {
    let r = NOTHING_YET
    const paid: number[] = []
    for (let minute = 1; minute <= 70; minute++) {
      const { rewards, gains } = earn(r, { kind: 'time' }, '2026-07-01')
      r = rewards
      if (gains.length) paid.push(minute)
    }
    expect(paid).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60])
    expect([r.coins, r.earned, r.timeMinutes, r.streak, r.days]).toEqual([60, 60, 60, 0, []])
    const next = earn(r, { kind: 'time' }, '2026-07-02').rewards
    expect([next.timeOn, next.timeMinutes, next.coins]).toEqual(['2026-07-02', 1, 60])
    expect(merge(r, next)).toMatchObject({ timeOn: '2026-07-02', timeMinutes: 1, coins: 60 })
    expect(parseRewards(JSON.stringify(r)).timeMinutes).toBe(60)
  })
  it('keeps ratings of 1 to 5, and the first browser’s choice', () => {
    const [ours, theirs] = ([{ a: 5 }, { a: 2, b: 1 }] as Record<string, number>[]).map((songRatings) => ({ ...NOTHING_YET, songRatings }))
    expect(merge(ours, theirs).songRatings).toEqual({ a: 5 })
    expect(parseRewards(JSON.stringify({ songRatings: { a: 5, b: 0, c: 6, d: '3', e: 2.5 } })).songRatings).toEqual({ a: 5 })
    expect(parseRewards('{}').songRatings).toEqual({})
  })
  it('treats favourite songs the same way', () => {
    const [ours, theirs] = [['a'], ['a', 'b']].map((favouriteSongs) => ({ ...NOTHING_YET, favouriteSongs }))
    expect(merge(ours, theirs).favouriteSongs).toEqual(['a'])
    expect(parseRewards(JSON.stringify(theirs)).favouriteSongs).toEqual(['a', 'b'])
    expect(parseRewards('{}').favouriteSongs).toEqual([])
  })
  it('takes the favourites of the first, so removing one is not undone', () => {
    const [ours, theirs] = [['C'], ['C', 'Dm7']].map((favourites) => ({ ...NOTHING_YET, favourites }))
    expect(merge(ours, theirs).favourites).toEqual(['C'])
    expect(parseRewards(JSON.stringify(theirs)).favourites).toEqual(['C', 'Dm7'])
  })
  it('never gives spent coins back', () => {
    const koa = ITEMS.find((i) => i.id === 'koa')!
    const rich = { ...NOTHING_YET, coins: 100, earned: 100 }
    expect(merge(rich, buy(rich, koa))).toMatchObject({ coins: 40, owned: ['koa'] })
  })
})

describe('skill levels', () => {
  it.each([[0, 1, 0], [1, 1, 1], [2, 2, 0], [5, 3, 0], [9, 4, 0]])('%d points', (points, level, into) => {
    expect(skillLevel(points)).toEqual({ level, stars: level - 1, into, span: level + 1 })
  })
})

it('survives missing or damaged saved data', () => {
  for (const text of [null, 'null', '{oops', '[]', '{"coins":-4,"streak":"x","lastDay":"soon","lessons":3}']) {
    expect(parseRewards(text)).toEqual(NOTHING_YET)
  }
  const r = tune(NOTHING_YET, '2027-01-01')
  expect(parseRewards(JSON.stringify(r))).toEqual(r)
})
