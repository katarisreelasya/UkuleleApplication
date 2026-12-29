import { expect, it } from 'vitest'
import { lineAt, lineInBar, linesOf, recordingOf } from './words'

it('reads one line of words at a time, without the gaps between verses', () => {
  expect(linesOf(' one \n\n two\r\nthree\n')).toEqual(['one', 'two', 'three'])
})
it('moves on after the bars of a line, and starts again', () => {
  expect([-3, 0, 1, 2, 5, 6].map((bar) => lineInBar(bar, 2, 3))).toEqual([-1, 0, 0, 1, 2, 0])
  expect(lineInBar(0, 2, 0)).toBe(-1)
})
it('follows the times tapped in', () => {
  expect([0, 4, 7.9, 8, 60].map((t) => lineAt(t, [4, 8]))).toEqual([-1, 0, 0, 1, 1])
  expect(lineAt(5)).toBe(-1)
})
it('finds the recording of a practice song', () => {
  const songs = [{ id: 'a', title: 'My tune' }, { id: 'b', title: '02 - O_Cheliya (live)' }]
  expect(recordingOf({ id: 'x', title: 'O Cheliya' }, songs, {})?.id).toBe('b')
  expect(recordingOf({ id: 'x', title: 'O Cheliya' }, songs, { x: 'a' })?.id).toBe('a')
  expect(recordingOf({ id: 'x', title: 'Raabta' }, songs, { x: 'gone' })).toBeUndefined()
})
