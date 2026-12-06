import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/rozha-one'
import '@fontsource/mukta/400.css'
import '@fontsource/mukta/600.css'
import '@fontsource/mukta/700.css'
import './index.css'
import App from './App.tsx'
import { initOneSignal } from './lib/notifications'
import { initAnalytics } from './lib/analytics'

// Push notifications (SDK loads only for already-subscribed devices) and
// analytics (script injected after first paint).
initOneSignal()
initAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
