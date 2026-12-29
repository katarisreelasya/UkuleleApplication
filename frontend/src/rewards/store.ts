import { create } from 'zustand'
import { dayOf, earn, parseRewards, type Activity, type Gain, type Rewards } from './rules'

const KEY = 'ukesync-rewards'
const load = () => parseRewards(localStorage.getItem(KEY))

interface RewardState {
  rewards: Rewards
  /** What was just earned, for the message on screen. The id tells two equal gains apart. */
  latest: { id: number; gains: Gain[] } | null
}

export const useRewards = create<RewardState>(() => ({ rewards: load(), latest: null }))

export function reward(activity: Activity) {
  // Start from what is saved: another window may have earned something since
  const { rewards, gains } = earn(load(), activity, dayOf(new Date()))
  if (!gains.length) return
  localStorage.setItem(KEY, JSON.stringify(rewards))
  useRewards.setState((s) => ({ rewards, latest: { id: (s.latest?.id ?? 0) + 1, gains } }))
}

export const dismissLatest = () => useRewards.setState({ latest: null })

window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) useRewards.setState({ rewards: load() })
})
