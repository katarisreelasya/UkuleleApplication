import { create } from 'zustand'
import { api, onSignedOut } from '../api'
import type { Person } from '../types'
import { change } from './drawers'

interface Account {
  /** The server has said who is signed in */
  known: boolean
  user: Person | null
  /** Nobody has an account in this copy of UkeSync yet */
  fresh: boolean
  /** Left out until Google sign-in is set up */
  google: string | null
}
export const useAccount = create<Account>(() => ({ known: false, user: null, fresh: false, google: null }))

export async function loadAccount() {
  try {
    const { user, fresh, google_client_id } = await api.session()
    if (user) enter(user)
    useAccount.setState({ known: true, fresh, google: google_client_id })
  } catch {
    // The server is away. AccountGate asks again.
  }
}

/** Opens the app as this person, with what they left in this browser */
export function enter(user: Person) {
  if (change(localStorage, user.id)) location.reload() // everything read its saved things when the page opened
  else useAccount.setState({ user })
}

export async function signOut() {
  await api.signOut()
  change(localStorage, null)
  history.replaceState(null, '', location.pathname) // whoever signs in next starts at Home
  location.reload()
}

onSignedOut(() => useAccount.setState({ user: null }))
