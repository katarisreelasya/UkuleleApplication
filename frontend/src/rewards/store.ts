import { create } from 'zustand'
import { api } from '../api'
import { seedDone } from '../learn/progress'
import { setVoice } from '../sound'
import { newBadges, type Badge } from './badges'
import { dayOf, earn, levelOf, merge, NAME_LENGTH, parseRewards, type Activity, type Gain, type Rewards } from './rules'
import { buy, buyCourse, use, type Item } from './shop'

const KEY = 'ukesync-rewards'
const load = () => parseRewards(localStorage.getItem(KEY))
const same = (a: Rewards, b: Rewards) => JSON.stringify(a) === JSON.stringify(b)

export const PLAY_GOAL = 60 // seconds of playing along that count as one

interface RewardState {
  rewards: Rewards
  /** Seconds played towards the next PLAY_GOAL */
  playSeconds: number
  /** What was just earned, for the message on screen. The id tells two equal messages apart. */
  latest: { id: number; gains: Gain[]; badges: Badge[]; level: number | null } | null
}

export const useRewards = create<RewardState>(() => ({ rewards: load(), playSeconds: 0, latest: null }))

const voiceOf = (state: RewardState) => setVoice(state.rewards.using.sound)
voiceOf(useRewards.getState())
useRewards.subscribe(voiceOf)

let changedHere = false
let syncing = Promise.resolve()

/**
 * Bring this browser and UkeSync's own copy together. The browser's copy keeps things working while
 * the server is away, and the server's gives every browser the same streak.
 */
export function syncRewards() {
  syncing = syncing.then(async () => {
    try {
      const saved = await api.progress()
      const theirs = parseRewards(JSON.stringify(saved))
      const first = Object.keys(saved).length === 0 // nothing there yet, so this browser's choices are the ones to keep
      const ours = load()
      const both = parseRewards(JSON.stringify(changedHere || first ? merge(ours, theirs) : merge(theirs, ours)))
      changedHere = false
      if (!same(both, ours)) {
        localStorage.setItem(KEY, JSON.stringify(both))
        seedDone(both.lessons)
        useRewards.setState({ rewards: both })
      }
      if (!same(both, theirs)) {
        changedHere = true // until it has arrived
        await api.saveProgress(both)
        if (same(load(), both)) changedHere = false
      }
    } catch {
      // The server is away. The next change, or coming back to this page, tries again.
    }
  })
  return syncing
}

// Every change starts from what is saved: another window may have changed something since
function save(before: Rewards, rewards: Rewards, gains: Gain[]) {
  if (rewards === before) return
  localStorage.setItem(KEY, JSON.stringify(rewards))
  const badges = newBadges(before, rewards)
  const { level } = levelOf(rewards.earned)
  const rose = level > levelOf(before.earned).level
  useRewards.setState((s) => ({
    rewards,
    latest: gains.length || badges.length ? { id: (s.latest?.id ?? 0) + 1, gains, badges, level: rose ? level : null } : s.latest,
  }))
  changedHere = true
  void syncRewards()
}

export function reward(activity: Activity) {
  const before = load()
  const { rewards, gains } = earn(before, activity, dayOf(new Date()))
  save(before, rewards, gains)
}

let played = 0
/** Count time spent playing along. Each full minute counts, whether it was one song or several. */
export function addPlayTime(seconds: number, song: boolean) {
  played += seconds
  if (played >= PLAY_GOAL) {
    played -= PLAY_GOAL
    reward({ kind: 'play', song })
  }
  const whole = Math.floor(played)
  if (whole !== useRewards.getState().playSeconds) useRewards.setState({ playSeconds: whole })
}

export function rename(name: string) {
  const before = load()
  save(before, { ...before, name: name.trim().slice(0, NAME_LENGTH) }, [])
}

function toggle(list: 'favourites' | 'favouriteSongs', item: string) {
  const before = load()
  const had = before[list]
  save(before, { ...before, [list]: had.includes(item) ? had.filter((i) => i !== item) : [...had, item] }, [])
}
export const toggleFavourite = (chord: string) => toggle('favourites', chord)
export const toggleFavouriteSong = (id: string) => toggle('favouriteSongs', id)

/** 0 takes the rating away */
export function rateSong(id: string, stars: number) {
  const before = load()
  const { [id]: _, ...others } = before.songRatings
  save(before, { ...before, songRatings: stars ? { ...others, [id]: stars } : others }, [])
}

export function buyItem(item: Item) {
  const before = load()
  save(before, buy(before, item), [])
}

export function unlockCourse(course: number) {
  const before = load()
  save(before, buyCourse(before, course), [])
}

export function useItem(item: Item) {
  const before = load()
  save(before, use(before, item), [])
}

export const dismissLatest = () => useRewards.setState({ latest: null })

window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) useRewards.setState({ rewards: load() })
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void syncRewards()
})
