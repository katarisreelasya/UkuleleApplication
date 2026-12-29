import { expect, it } from 'vitest'
import { judgeString, PASS, scoreOf, type Result } from './hear'

it('gives half marks, not none, for strings that are not quite clean', () => {
  const heard = { midi: 60, cents: 0, clear: 1, faded: 5 }
  const grade = (change: Partial<typeof heard>) => judgeString(1, 0, { ...heard, ...change }).grade
  expect([{ clear: 0.5 }, { faded: 22 }, { cents: 40 }].map(grade)).toEqual(['good', 'good', 'good'])
  expect([{ clear: 0.3 }, { faded: 26 }, { cents: 49 }, { midi: 61, cents: -45 }].map(grade)).toEqual(['soft', 'soft', 'soft', 'soft'])
  expect([{ clear: 0.1 }, { faded: 31 }, { midi: 61 }, { midi: 61, cents: -30 }].map(grade)).toEqual(['bad', 'bad', 'bad', 'bad'])
})

it('passes with one thing wrong, but not two', () => {
  const good: Result = { grade: 'good', note: '' }
  expect(scoreOf([good, good, good, good, good])).toBe(100)
  expect(scoreOf([good, good, good, good, { ...good, grade: 'soft' }])).toBe(90)
  expect(scoreOf([good, good, good, good, { ...good, grade: 'bad' }])).toBe(80)
  expect(80).toBeGreaterThanOrEqual(PASS)
  expect(scoreOf([good, good, good, { ...good, grade: 'bad' }, { ...good, grade: 'bad' }])).toBeLessThan(PASS)
})
