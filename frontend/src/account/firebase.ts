import { initializeApp } from 'firebase/app'
import {
  browserPopupRedirectResolver, createUserWithEmailAndPassword, GoogleAuthProvider, initializeAuth, inMemoryPersistence,
  sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile,
} from 'firebase/auth'

// These settings are public: every page that uses Firebase shows them. The server checks each sign-in itself.
const app = initializeApp({
  apiKey: 'AIzaSyAGBnJ5-Azsm_XNSq-aR3hLCgMX7GIaDh4',
  authDomain: 'ukesync.firebaseapp.com',
  projectId: 'ukesync',
  appId: '1:252762018699:web:7aa2c694e8bce51dedd58e',
})
// Nothing of Firebase's is kept in the browser, as UkeSync's own cookie remembers who is signed in
const auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver })

const SAYS: Record<string, string> = {
  'invalid-credential': 'The email or the password is wrong.',
  'user-not-found': 'The email or the password is wrong.',
  'wrong-password': 'The email or the password is wrong.',
  'invalid-email': 'Type a whole email address, such as name@example.com.',
  'email-already-in-use': 'This email has an account already. Sign in instead.',
  'weak-password': 'Choose a longer password, of at least 8 characters.',
  'password-does-not-meet-requirements': 'Choose a stronger password.',
  'too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'network-request-failed': 'Signing in needs the internet. Check your connection and try again.',
  'popup-blocked': 'The browser blocked Google’s window. Allow pop-ups for UkeSync and try again.',
  'user-disabled': 'This account has been turned off.',
  'unauthorized-domain': 'Google sign-in works at http://localhost:5173 only, until this address is allowed in Firebase.',
}

/** Says a Firebase mistake in plain words. Closing Google's window is not a mistake. */
async function plain<T>(work: Promise<T>): Promise<T> {
  try {
    return await work
  } catch (problem) {
    const code = String((problem as { code?: string }).code ?? '').replace('auth/', '')
    if (code === 'popup-closed-by-user' || code === 'cancelled-popup-request') throw new Error('')
    throw new Error(SAYS[code] ?? `Signing in did not work (${code || 'unknown'}). Try again.`)
  }
}

export async function withGoogle() {
  const google = new GoogleAuthProvider()
  google.setCustomParameters({ prompt: 'select_account' })
  await plain(signInWithPopup(auth, google))
}
export const withEmail = (email: string, password: string) => plain(signInWithEmailAndPassword(auth, email.trim(), password))
export async function join(name: string, email: string, password: string) {
  const { user } = await plain(createUserWithEmailAndPassword(auth, email.trim(), password))
  await plain(updateProfile(user, { displayName: name.trim() }))
  await sendLink()
}
export const sendLink = () => plain(sendEmailVerification(auth.currentUser!))
/**
 * Firebase says yes to any email, but sends nothing to one it does not know. An account from before Firebase is
 * introduced first, with a password nobody sees: only the link in the email gives it a real one.
 */
export async function forgot(email: string, old: boolean) {
  if (old) {
    const unseen = Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => n.toString(16).padStart(2, '0')).join('')
    await plain(createUserWithEmailAndPassword(auth, email.trim(), `Uk!${unseen}`).catch((problem) => {
      if (problem.code !== 'auth/email-already-in-use') throw problem // introduced earlier
    }))
  }
  await plain(sendPasswordResetEmail(auth, email.trim()))
}

/** Asks Firebase again whether the link in the email has been opened */
export async function isConfirmed() {
  await plain(auth.currentUser!.reload())
  return auth.currentUser!.emailVerified
}
/** Proves to the server who this is */
export const proof = () => plain(auth.currentUser!.getIdToken(true))
