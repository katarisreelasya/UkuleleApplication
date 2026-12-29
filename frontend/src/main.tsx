import '@fontsource-variable/bricolage-grotesque'
import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AccountGate } from './account/AccountGate'
import { App } from './App'
import { Rescue } from './components/Rescue'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <Rescue>
        <AccountGate><App /></AccountGate>
      </Rescue>
    </MotionConfig>
  </StrictMode>,
)
