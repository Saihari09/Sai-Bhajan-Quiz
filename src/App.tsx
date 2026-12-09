import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router'
import { HubPage } from './pages/HubPage'
import { startScoreSync } from './lib/scoreSync'
import { InstallBanner } from './components/InstallBanner'
import { DayLink } from './components/v2/DayLink'
import { SettingsSheet } from './components/v2/SettingsSheet'
import { HowToPlay } from './components/v2/HowToPlay'
import { Toast } from './components/v2/Toast'
import { setDeferredPrompt } from './lib/installPrompt'
import { useInstallStore } from './store/installStore'
import { useSettingsStore, applyTextScale } from './store/settingsStore'
import { migrateFromV1 } from './store/progressStore'

// Only the hub ships in the first bundle — every other route loads on tap.
const BhajanOfDayPage = lazy(() => import('./pages/BhajanOfDayPage').then((m) => ({ default: m.BhajanOfDayPage })))
const HeardlePage = lazy(() => import('./pages/HeardlePage').then((m) => ({ default: m.HeardlePage })))
const WordSearchPage = lazy(() => import('./pages/WordSearchPage').then((m) => ({ default: m.WordSearchPage })))
const AntakshariPage = lazy(() => import('./pages/AntakshariPage').then((m) => ({ default: m.AntakshariPage })))
const LyricTrailPage = lazy(() => import('./pages/LyricTrailPage').then((m) => ({ default: m.LyricTrailPage })))
const CrosswordPage = lazy(() => import('./pages/CrosswordPage').then((m) => ({ default: m.CrosswordPage })))
const DeityPuzzlePage = lazy(() => import('./pages/DeityPuzzlePage').then((m) => ({ default: m.DeityPuzzlePage })))
const LineBuilderPage = lazy(() => import('./pages/LineBuilderPage').then((m) => ({ default: m.LineBuilderPage })))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })))
const PreviousDaysPage = lazy(() => import('./pages/PreviousDaysPage').then((m) => ({ default: m.PreviousDaysPage })))
const GamePage = lazy(() => import('./pages/GamePage').then((m) => ({ default: m.GamePage })))
const RevealPage = lazy(() => import('./pages/RevealPage').then((m) => ({ default: m.RevealPage })))
const ArchivePage = lazy(() => import('./pages/ArchivePage').then((m) => ({ default: m.ArchivePage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))

function RouteLoading() {
  return <p className="px-4 py-10 text-center text-lg text-ink-soft">Loading… 🪔</p>
}

const WELCOME_KEY = 'bhajan-bodh-welcome-seen'

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  // First V2 visit: the rules sheet opens as a welcome; ❓ reopens it anytime.
  const [rulesOpen, setRulesOpen] = useState(() => !localStorage.getItem(WELCOME_KEY))
  const [isWelcome] = useState(() => !localStorage.getItem(WELCOME_KEY))

  useEffect(() => {
    migrateFromV1()
    applyTextScale(useSettingsStore.getState().textScale)
    useInstallStore.getState().incrementVisit()
    startScoreSync()

    // WhatsApp invite links land as ?join=CODE — remember it for the leaderboard.
    const joinCode = new URLSearchParams(window.location.search).get('join')
    if (joinCode && /^[A-Za-z0-9]{6}$/.test(joinCode)) {
      localStorage.setItem('bhajan-bodh-pending-join', joinCode.toUpperCase())
    }

    const handler = (e: BeforeInstallPromptEvent) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className="flex min-h-svh flex-col">
        <header className="safe-top-pad sticky top-0 z-40 border-b border-line bg-paper px-4 pb-2.5">
          <div className="flex items-center justify-between">
            <DayLink to="/" className="flex items-center gap-2">
              <span className="text-2xl" aria-hidden>🪔</span>
              <h1 className="font-display text-2xl text-maroon">Bhajan Bodh</h1>
            </DayLink>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setRulesOpen(true)}
                className="min-h-12 rounded-2xl border border-line bg-ivory px-3 text-lg font-semibold text-ink"
                aria-label="How to play"
              >
                ❓ Help
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className="min-h-12 min-w-12 rounded-2xl border border-line bg-ivory px-3 text-xl"
                aria-label="Settings"
              >
                ⚙️
              </button>
            </div>
          </div>
        </header>
        <main className="flex flex-1 flex-col">
          <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<HubPage />} />
            <Route path="/bhajan" element={<BhajanOfDayPage />} />
            <Route path="/play/heardle" element={<HeardlePage />} />
            <Route path="/play/wordsearch" element={<WordSearchPage />} />
            <Route path="/play/antakshari" element={<AntakshariPage />} />
            <Route path="/play/lyrictrail" element={<LyricTrailPage />} />
            <Route path="/play/crossword" element={<CrosswordPage />} />
            <Route path="/play/deity" element={<DeityPuzzlePage />} />
            <Route path="/play/linebuilder" element={<LineBuilderPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/previous" element={<PreviousDaysPage />} />
            {/* Legacy V1 routes kept for the archive of past puzzles */}
            <Route path="/play/:date" element={<GamePage />} />
            <Route path="/reveal" element={<RevealPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
          </Suspense>
        </main>
        {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
        <HowToPlay
          open={rulesOpen}
          isWelcome={isWelcome}
          onClose={() => {
            localStorage.setItem(WELCOME_KEY, '1')
            setRulesOpen(false)
          }}
        />
        <Toast />
        <InstallBanner />
      </div>
    </BrowserRouter>
  )
}

export default App
