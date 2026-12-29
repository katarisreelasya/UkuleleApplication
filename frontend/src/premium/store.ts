import { create } from 'zustand'
import { api, Refused } from '../api'
import { useRewards } from '../rewards/store'
import type { PremiumState } from '../types'

const UNSENT = 'ukesync-payment'

interface Premium extends PremiumState {
  /** Nothing is locked until the server has said whether Premium is on, so that paid things never flash as locked */
  known: boolean
  /** A payment number the server has not taken yet. It is kept here, so that nobody who has paid loses it. */
  unsent: string | null
  /** Why the server refused a number */
  problem: string
}
export const usePremium = create<Premium>(() => ({ known: false, active: false, waiting: null, free_uploads: 10, unsent: localStorage.getItem(UNSENT), problem: '' }))

const keep = (state: PremiumState) => usePremium.setState({ ...state, known: true })

async function sendUnsent() {
  const { unsent } = usePremium.getState()
  if (!unsent) return
  try {
    keep(await api.payPremium(unsent))
  } catch (e) {
    // A number that is wrong stays wrong. Anything else is worth trying again.
    if (!(e instanceof Refused) || ![409, 422].includes(e.status)) throw e
    usePremium.setState({ problem: e.message })
  }
  localStorage.removeItem(UNSENT)
  usePremium.setState({ unsent: null })
}

export async function loadPremium() {
  try {
    keep(await api.premium())
    await sendUnsent()
  } catch {
    // Asked again when the app connects, and by the Premium page
  }
}

/** A number that cannot be sent now is sent as soon as the server answers */
export async function sendPayment(reference: string) {
  localStorage.setItem(UNSENT, reference)
  usePremium.setState({ unsent: reference, problem: '' })
  try {
    await sendUnsent()
  } catch {
    // The Premium page says so, and keeps trying
  }
}

/** Marks Premium among the things owned, for the locks of the courses. It is never saved with them. */
export const PREMIUM = 'premium'

export function useOwned(): string[] {
  const owned = useRewards((s) => s.rewards.owned)
  const active = usePremium((s) => s.active)
  return active ? [...owned, PREMIUM] : owned
}
