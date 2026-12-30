import { lazy, Suspense, useEffect } from 'react'
import { loadAccount, useAccount } from './store'

/** Loaded on its own, as Firebase is large and only this page needs it */
const LoginPage = lazy(() => import('./LoginPage').then((m) => ({ default: m.LoginPage })))

/** The app for whoever is signed in, and the login page for everyone else */
export function AccountGate({ children }: { children: React.ReactNode }) {
  const { known, user } = useAccount()
  useEffect(() => {
    if (known) return
    void loadAccount()
    const timer = setInterval(loadAccount, 2000)
    return () => clearInterval(timer)
  }, [known])
  return user ? children : <Suspense><LoginPage /></Suspense>
}
