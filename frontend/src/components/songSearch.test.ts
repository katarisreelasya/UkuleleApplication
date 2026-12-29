import { expect, it } from 'vitest'
import type { Song } from '../types'
import { findSongs, isDemo, levelFor } from './songSearch'

const song = (id: string, title: string, level: Song['level']) => ({ id, title, level }) as Song
const SONGS = [song('1', 'Island Sunrise', 'beginner'), song('2', 'Sunset Island', 'advanced'), song('3', 'Rain', null)]
const ids = (words: string, filter: Parameters<typeof findSongs>[2], ratings = {}) =>
  findSongs(SONGS, words, filter, ['3'], ratings).map((s) => s.id).join()

it('finds every word, in any order and case', () => {
  expect(ids('', 'all')).toBe('1,2,3')
  expect(ids(' SUN island ', 'all')).toBe('1,2')
  expect(ids('sunset', 'all')).toBe('2')
  expect(ids('piano', 'all')).toBe('')
})
it('filters by level and by heart, together with the words', () => {
  expect(ids('', 'beginner')).toBe('1')
  expect(ids('', 'popular')).toBe('3')
  expect(ids('island', 'advanced')).toBe('2')
  expect(ids('rain', 'beginner')).toBe('')
})
it('puts a rated song in the level of its stars', () => {
  expect([1, 2, 3, 4, 5].map((n) => levelFor(SONGS[0], { 1: n }))).toEqual(['beginner', 'beginner', 'intermediate', 'advanced', 'advanced'])
  expect(levelFor(SONGS[1], { 1: 1 })).toBe('advanced')
  expect(ids('', 'intermediate', { 1: 3, 3: 3 })).toBe('1,3')
  expect(ids('', 'beginner', { 1: 5 })).toBe('')
})
it('knows the demo songs from uploads', () => {
  expect(isDemo(song('4', 'demo-in-c', null))).toBe(true)
  expect(isDemo(song('5', 'demo-of-my-band', null))).toBe(false)
})
it('finds a song by its film or language too', () => {
  expect(findSongs([{ ...SONGS[0], also: 'Arya 2 Telugu' }, SONGS[1]], 'telugu arya', 'all', [], {}).map((s) => s.id)).toEqual(['1'])
})
