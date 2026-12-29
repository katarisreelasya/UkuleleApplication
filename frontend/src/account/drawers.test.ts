import { beforeEach, expect, it } from 'vitest'
import { change, WHO } from './drawers'

/** Enough of a browser's storage: its keys are listed like those of any object */
function box(): Storage {
  const kept: Record<string, unknown> = {}
  const hidden = (value: unknown) => ({ value, enumerable: false })
  return Object.defineProperties(kept, {
    getItem: hidden((k: string) => (kept[k] as string) ?? null),
    setItem: hidden((k: string, v: string) => { kept[k] = v }),
    removeItem: hidden((k: string) => { delete kept[k] }),
  }) as unknown as Storage
}
let storage: Storage
beforeEach(() => {
  storage = box()
  storage.setItem('ukesync-words', 'old')
})

it('leaves what was here to the first account', () => {
  expect(change(storage, 1)).toBe(false)
  expect(storage.getItem('ukesync-words')).toBe('old')
  expect(change(storage, 1)).toBe(false)
})
it('starts anyone else with nothing', () => {
  expect(change(storage, 2)).toBe(true)
  expect(storage.getItem('ukesync-words')).toBeNull()
})
it('keeps two people apart, and gives each their own back', () => {
  change(storage, 1)
  change(storage, null)
  expect(storage.getItem('ukesync-words')).toBeNull()
  change(storage, 2)
  storage.setItem('ukesync-words', 'theirs')
  expect(change(storage, 1)).toBe(true)
  expect(storage.getItem('ukesync-words')).toBe('old')
  change(storage, 2)
  expect(storage.getItem('ukesync-words')).toBe('theirs')
  expect(storage.getItem(WHO)).toBe('2')
})
