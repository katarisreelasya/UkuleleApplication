import { describe, expect, it } from 'vitest'
import { take, type Stroke } from './pretend'
import { judgePicking, type Due } from './rhythm'

const [Am, C, F, G] = [[2, 0, 0, 0], [0, 0, 0, 3], [2, 0, 1, 0], [0, 2, 3, 2]]
const grades = (v: { results: { grade: string }[] }) => v.results.map((r) => r.grade[0]).join('')

describe('picking', () => {
  const pickDue = (order: number[], frets: number[]): Due[] => order.map((s, i) => ({ at: i, name: 'x', note: { string: s, fret: frets[s] } }))
  const pickPlay = (order: number[], frets: number[]): Stroke[] => order.map((s, i) => ({ at: i, frets: frets.map((f, j) => (j === s ? f : null)) }))
  const roll = [0, 1, 2, 3, 0, 1, 2, 3]
  it.each([['C', C], ['Am', Am], ['F', F], ['G', G], ['open', [0, 0, 0, 0]]])('hears the roll on %s', (_, frets) => {
    for (const order of [roll, [3, 2, 1, 0, 3, 2, 1, 0], [0, 2, 1, 3, 0, 2, 1, 3], [0, 1, 0, 1, 2, 3, 2, 3]]) {
      const verdict = judgePicking(take(pickPlay(order, frets), 8), pickDue(order, frets))
      expect(verdict.score, `${order}: ${verdict.results.map((r) => r.note)}`).toBeGreaterThanOrEqual(95)
    }
  })
  it('says which finger should have played', () => {
    const verdict = judgePicking(take(pickPlay([0, 2, 1, 3, 0, 1, 2, 3], C), 8), pickDue(roll, C))
    expect(grades(verdict)).toBe('gbbggggg')
    expect(verdict.results[1].note).toBe('I heard the E string. It should be C, played with your index finger.')
  })
  it('notices a strum in place of a string', () => {
    const verdict = judgePicking(take(roll.map((_, i) => ({ at: i, frets: C })), 8), pickDue(roll, C))
    expect(verdict.score).toBe(0)
    expect(verdict.advice).toContain('More than one string')
  })
})
