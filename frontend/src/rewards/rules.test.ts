import { describe, expect, it } from 'vitest'
import { currentStreak, dayOf, doneToday, earn, lastWeek, NOTHING_YET, parseRewards, type Rewards } from './rules'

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
  it('shows the days of the streak in the last week', () => {
    const week = lastWeek(two, '2027-01-02')
    expect(week.map((d) => d.done)).toEqual([false, false, false, false, true, true, false])
    expect(week[6].day).toBe('2027-01-02')
    expect(lastWeek(NOTHING_YET, '2027-01-02').some((d) => d.done)).toBe(false)
  })
})

it('survives missing or damaged saved data', () => {
  for (const text of [null, 'null', '{oops', '[]', '{"coins":-4,"streak":"x","lastDay":"soon","lessons":3}']) {
    expect(parseRewards(text)).toEqual(NOTHING_YET)
  }
  const r = tune(NOTHING_YET, '2027-01-01')
  expect(parseRewards(JSON.stringify(r))).toEqual(r)
})
