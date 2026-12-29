import { create } from 'zustand'
import { setVoice } from '../sound'
import { newBadges, type Badge } from './badges'
import { dayOf, earn, levelOf, parseRewards, type Activity, type Gain, type Rewards } from './rules'
import { buy, use, type Item } from './shop'

const KEY = 'ukesync-rewards'
const load = () => parseRewards(localStorage.getItem(KEY))

interface RewardState {
  rewards: Rewards
  /** What was just earned, for the message on screen. The id tells two equal messages apart. */
  latest: { id: number; gains: Gain[]; badges: Badge[]; level: number | null } | null
}

export const useRewards = create<RewardState>(() => ({ rewards: load(), latest: null }))

const voiceOf = (state: RewardState) => setVoice(state.rewards.using.sound)
voiceOf(useRewards.getState())
useRewards.subscribe(voiceOf)

// Every change starts from what is saved: another window may have changed something since
function save(before: Rewards, rewards: Rewards, gains: Gain[]) {
  localStorage.setItem(KEY, JSON.stringify(rewards))
  const badges = newBadges(before, rewards)
  const { level } = levelOf(rewards.earned)
  const rose = level > levelOf(before.earned).level
  useRewards.setState((s) => ({
    rewards,
    latest: gains.length || badges.length ? { id: (s.latest?.id ?? 0) + 1, gains, badges, level: rose ? level : null } : s.latest,
  }))
}

export function reward(activity: Activity) {
  const before = load()
  const { rewards, gains } = earn(before, activity, dayOf(new Date()))
  if (gains.length) save(before, rewards, gains)
}

export function buyItem(item: Item) {
  const before = load()
  save(before, buy(before, item), [])
}

export function useItem(item: Item) {
  const before = load()
  save(before, use(before, item), [])
}

export const dismissLatest = () => useRewards.setState({ latest: null })

window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) useRewards.setState({ rewards: load() })
})
