import { useEffect } from 'react'
import { LoginPage } from './LoginPage'
import { loadAccount, useAccount } from './store'

/** The app for whoever is signed in, and the login page for everyone else */
export function AccountGate({ children }: { children: React.ReactNode }) {
  const { known, user } = useAccount()
  useEffect(() => {
    if (known) return
    void loadAccount()
    const timer = setInterval(loadAccount, 2000)
    return () => clearInterval(timer)
  }, [known])
  return user ? children : <LoginPage />
}
