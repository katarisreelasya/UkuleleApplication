import { describe, expect, it } from 'vitest'
import { BADGES, hasBadge, newBadges } from './badges'
import { earn, levelOf, NOTHING_YET, parseRewards, type Rewards } from './rules'
import { buy, DEFAULTS, FINISHES, ITEMS, use, type Slot } from './shop'

const item = (id: string) => ITEMS.find((i) => i.id === id)!
const rich: Rewards = { ...NOTHING_YET, coins: 100, earned: 100 }

describe('levels', () => {
  it.each([[0, 1], [49, 1], [50, 2], [149, 2], [150, 3], [300, 4], [2250, 10]])('%d coins earned is level %d', (earned, level) => {
    expect(levelOf(earned).level).toBe(level)
  })
  it('counts progress inside the level', () => {
    expect(levelOf(75)).toEqual({ level: 2, into: 25, span: 100 })
  })
  it('does not drop when coins are spent', () => {
    const after = buy(rich, item('koa'))
    expect(after.coins).toBe(40)
    expect(levelOf(after.earned)).toEqual(levelOf(rich.earned))
  })
  it('counts coins saved before levels existed', () => {
    expect(parseRewards('{"coins":160}').earned).toBe(160)
  })
})

describe('shop', () => {
  it('gives every item its own id, and every slot a free one that is the default', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
    for (const slot of Object.keys(DEFAULTS) as Slot[]) {
      expect(ITEMS.filter((i) => i.slot === slot && i.price === 0).map((i) => i.id)).toEqual([DEFAULTS[slot]])
    }
    for (const i of ITEMS.filter((i) => i.slot === 'finish')) expect(FINISHES[i.id]).toBeDefined()
  })
  it('unlocks an item and uses it at once', () => {
    expect(buy(rich, item('koa'))).toMatchObject({ coins: 40, owned: ['koa'], using: { finish: 'koa', sound: 'classic' } })
  })
  it('never charges twice or goes below zero', () => {
    const once = buy(rich, item('koa'))
    expect(buy(once, item('koa'))).toBe(once)
    expect(buy(rich, item('crown'))).toBe(rich)
    expect(buy({ ...rich, coins: 60 }, item('koa')).coins).toBe(0)
  })
  it('only uses what is owned', () => {
    expect(use(rich, item('koa'))).toBe(rich)
    expect(use(buy(rich, item('koa')), item('slate')).using.finish).toBe('slate')
  })
  it('falls back to the free item if the saved one is not owned or not real', () => {
    const using = (text: string) => parseRewards(text).using
    expect(using('{"using":{"finish":"gold","sound":"kazoo","outfit":"koa"},"owned":["koa"]}')).toEqual(DEFAULTS)
    const bought = buy(rich, item('koa'))
    expect(parseRewards(JSON.stringify(bought))).toEqual(bought)
  })
})

describe('badges', () => {
  it('starts with none', () => expect(BADGES.some((b) => hasBadge(NOTHING_YET, b))).toBe(false))
  it('announces a badge once', () => {
    const one = earn(NOTHING_YET, { kind: 'practice', id: 'a', setSize: 2 }, '2027-01-01').rewards
    const two = earn(one, { kind: 'practice', id: 'b', setSize: 2 }, '2027-01-01').rewards
    expect(newBadges(NOTHING_YET, one).map((b) => b.id)).toEqual(['warmed-up'])
    expect(newBadges(one, two).map((b) => b.id)).toEqual(['full-set'])
  })
  it('counts tunings and streaks across days, and keeps the streak badge after a break', () => {
    let r = NOTHING_YET
    for (const day of ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-09']) r = earn(r, { kind: 'tuning' }, day).rewards
    expect(r).toMatchObject({ tunings: 4, streak: 1, best: 3 })
    expect(BADGES.filter((b) => hasBadge(r, b)).map((b) => b.id)).toEqual(['good-ear', 'streak-3'])
  })
})
