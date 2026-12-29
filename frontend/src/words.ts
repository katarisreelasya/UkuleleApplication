/** The words of a song, pasted in by the player and kept in this browser only */
import { create } from 'zustand'

export interface Words {
  text: string
  /** Bars that each line lasts, where the song is an exercise with a steady beat */
  bars: number
  /** Second at which each line starts, tapped in along with a recording */
  times?: number[]
}

const WORDS_KEY = 'ukesync-words'
const RECORDINGS_KEY = 'ukesync-recordings'

function read<T>(key: string): Record<string, T> {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  } catch {
    return {}
  }
}

/** `recordings` holds the uploaded song that belongs to a practice song */
export const useWords = create<{ words: Record<string, Words>; recordings: Record<string, string> }>(() => ({
  words: read(WORDS_KEY), recordings: read(RECORDINGS_KEY),
}))

export function saveWords(id: string, words: Words | null) {
  const all = { ...read<Words>(WORDS_KEY) }
  if (words?.text.trim()) all[id] = words
  else delete all[id]
  localStorage.setItem(WORDS_KEY, JSON.stringify(all))
  useWords.setState({ words: all })
}

export function saveRecording(practice: string, song: string) {
  const all = { ...read<string>(RECORDINGS_KEY), [practice]: song }
  localStorage.setItem(RECORDINGS_KEY, JSON.stringify(all))
  useWords.setState({ recordings: all })
}

export const linesOf = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

/** The line to sing in a bar. They start again after the last one. */
export const lineInBar = (bar: number, bars: number, count: number) => (bar < 0 || !count ? -1 : Math.floor(bar / bars) % count)

/** The line to sing at a time, or -1 before the first */
export const lineAt = (time: number, times: number[] = []) => times.findLastIndex((t) => time >= t)

const letters = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
/** The upload chosen for a practice song, or one that has its name */
export const recordingOf = <T extends { id: string; title: string }>(practice: { id: string; title: string }, songs: T[], chosen: Record<string, string>) =>
  songs.find((s) => s.id === chosen[practice.id]) ?? songs.find((s) => letters(s.title).includes(letters(practice.title)))
