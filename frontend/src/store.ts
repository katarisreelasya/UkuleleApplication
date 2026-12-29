import { create } from 'zustand'
import type { Loop, TabNote } from './types'

export type Mode = 'strum' | 'tune'
export const RATES = [0.5, 0.75, 1]

interface PlayerState {
  mode: Mode
  /** Index into lesson.events, or -1 */
  active: number
  /** Which of the bar's eight half-beat slots is sounding, or -1 */
  slot: number
  /** Index of the last note started in `tab`, or -1 */
  note: number
  /** The notes to show and play for the current mode */
  tab: TabNote[]
  time: number
  playing: boolean
  /** Beats left in the count-in, or 0 */
  counting: number
  rate: number
  loop: Loop | null
  countIn: boolean
  metronome: boolean
  /** Play the lesson on UkeSync's own ukulele, along with the song */
  guide: boolean
  /** A voice says each fret of the tune just before its note */
  sayFrets: boolean
  /** What it says along with the song, and when. Empty while it has nothing to say. */
  calls: { at: number; sounds: AudioBuffer[] }[]
  songVolume: number
  leftHanded: boolean
  /** The song has loaded and can be played */
  ready: boolean
  /** Supplied by the mounted player */
  toggle: () => void
  seek: (time: number) => void
  pause: () => void
  now: () => number
}

const LEFT_HANDED_KEY = 'ukesync-left-handed'

/** What a lesson starts from. Preferences such as speed carry over between songs. */
export const AT_REST = {
  active: -1, slot: -1, note: -1, time: 0, playing: false, counting: 0, loop: null, ready: false, calls: [],
  toggle: () => {},
  seek: () => {}, pause: () => {}, now: () => 0,
}

export const usePlayer = create<PlayerState>(() => ({
  ...AT_REST,
  mode: 'strum',
  tab: [],
  rate: 1,
  countIn: true,
  metronome: false,
  guide: false,
  sayFrets: true,
  songVolume: 1,
  leftHanded: localStorage.getItem(LEFT_HANDED_KEY) === 'yes',
}))

export function setLeftHanded(leftHanded: boolean) {
  localStorage.setItem(LEFT_HANDED_KEY, leftHanded ? 'yes' : 'no')
  usePlayer.setState({ leftHanded })
}
