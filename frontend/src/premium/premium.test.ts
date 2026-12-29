import { expect, it } from 'vitest'
import { BASIC_SONGS } from '../practice/basicSongs'
import { INDIAN_SONGS, LANGUAGES } from '../practice/indianSongs'
import { TABS } from '../practice/tabs'
import { COUNTS, isFree, isFreeChord, openFirst } from './free'
import { PAY_LINK } from './pay'
import { QR_LINK } from './qr'

it('draws the QR code for the link that is paid', () => expect(QR_LINK).toBe(PAY_LINK))

it('leaves every basic song free, and four in each language', () => {
  expect(BASIC_SONGS.every((s) => isFree(s.id))).toBe(true)
  for (const l of LANGUAGES) expect(INDIAN_SONGS.filter((s) => s.language === l && isFree(s.id))).toHaveLength(4)
})
it('has something free in every group of tabs, and keeps some for Premium', () => {
  for (const g of TABS) expect(g.drills.some((d) => isFree(d.id))).toBe(true)
  expect(COUNTS.freeSongs).toBeLessThan(COUNTS.songs)
  expect(COUNTS.freeDrills).toBe(35)
  expect(COUNTS.freeDrills).toBeLessThan(COUNTS.drills)
})
it('puts the ones that can be played first, in the order they were in', () =>
  expect(openFirst([{ id: 'x' }, { id: 'ode' }, { id: 'y' }, { id: 'mary' }], isFree).map((s) => s.id)).toEqual(['ode', 'mary', 'x', 'y']))
it('keeps the everyday chords free', () => expect(['', 'm', '7', 'maj7', 'sus4'].map((quality) => isFreeChord({ quality }))).toEqual([true, true, true, false, false]))
