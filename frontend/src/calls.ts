import type { Loop, TabNote } from './types'

export type Speed = 'clear' | 'quick'

/** What the voice says for one note, and when, in the song's own time. Before 0 is during the count-in. */
export interface Call {
  at: number
  /** Names of the clips, made by scripts/make_voice.py */
  words: string[]
  speed: Speed
}

const STRINGS = ['G', 'C', 'E', 'A']
const LEAD = 0.15 // seconds between the end of a call and its note, to get the finger there
const AHEAD = 1.2 // a call further from its note than this would only confuse
const REMIND = 3 // after this long a rest, name the string again

const fretWords = (note: TabNote, named: boolean) => [
  `${named ? STRINGS[note.string] : ''}${note.fret}`, ...(note.slide == null ? [] : [`to${note.slide}`]),
]
export const wordsFor = (notes: TabNote[]) => notes.flatMap((n) => fretWords(n, true))

/** Every clip that calling this tune could need */
export const allWords = (tab: TabNote[]) => [...new Set(tab.flatMap((n) => [...fretWords(n, true), ...fretWords(n, false)]))]

/** The notes in the order they are heard. Going round a loop, the first ones come again after the last. */
function heard(tab: TabNote[], loop: Loop | null): TabNote[] {
  if (!loop) return tab
  const lap = tab.filter((n) => n.start >= loop.start && n.start < loop.end)
  return [...lap, ...lap.map((n) => ({ ...n, start: n.start + loop.end - loop.start }))]
}

/**
 * Time the calls so that each ends just before its note, and none talk over each other. The string is
 * named only when it changes. Notes that follow closely are called quickly, then earlier; where even
 * that is too much, some are left out.
 */
export function planCalls(tab: TabNote[], rate: number, loop: Loop | null, lengthOf: (word: string, speed: Speed) => number): Call[] {
  const lengthOfAll = (words: string[], speed: Speed) => words.reduce((sum, w) => sum + lengthOf(w, speed), 0)
  let notes = heard(tab, loop)
  for (;;) {
    const calls: Call[] = []
    const kept: TabNote[] = []
    let free = Infinity // the voice is busy from here on, in seconds of real time
    for (let i = notes.length - 1; i >= 0; i--) {
      const note = notes[i]
      const before = notes[i - 1] as TabNote | undefined
      const due = note.start / rate
      const end = Math.min(due - LEAD, free)
      const named = !before || before.string !== note.string || due - before.start / rate > REMIND
      const words = fretWords(note, named)
      const room = before ? end - (before.start / rate - LEAD) : Infinity
      const speed: Speed = lengthOfAll(words, 'clear') <= room ? 'clear' : 'quick'
      const begin = end - lengthOfAll(words, speed)
      if (begin < due - AHEAD) continue
      calls.unshift({ at: begin * rate, words, speed })
      kept.unshift(note)
      free = begin
    }
    // Leaving a note out can change which string was named last, so go over it again without it
    if (kept.length === notes.length) return loop ? calls.filter((c) => c.at < loop.end) : calls
    notes = kept
  }
}
