import { useState } from 'react'
import { Icon } from '../components/Icon'
import { signOut } from './store'

export function LogOut({ className }: { className: string }) {
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready')
  async function leave() {
    setState('busy')
    try {
      await signOut()
    } catch {
      setState('failed')
    }
  }
  return (
    <button className={className} disabled={state === 'busy'} onClick={() => void leave()}>
      <Icon name="logout" className="size-6" />
      <span role={state === 'failed' ? 'alert' : undefined}>{state === 'failed' ? 'Try again' : 'Log out'}</span>
    </button>
  )
}
