import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { format } from 'date-fns'
import { realTodayString } from '../lib/dateUtils'
import { AnimatePresence } from 'framer-motion'
import { SupportModal } from '../components/SupportModal'
import { NotificationPrompt } from '../components/NotificationPrompt'
import { useInstallStore } from '../store/installStore'
import { useSettingsStore } from '../store/settingsStore'
import { useDailyBundle } from '../hooks/useDailyBundle'
import { LoadingOrRetry } from '../components/v2/LoadingOrRetry'
import { useProgressStore, dayPoints, lifetimeLamps, currentStreak } from '../store/progressStore'
import { Celebration } from '../components/v2/Celebration'
import { playChime } from '../lib/chime'
import { generateShareCard } from '../lib/shareCard'
import { ALL_GAMES } from '../lib/daily'
import { getTodayString } from '../lib/dateUtils'
import { useToastStore } from '../store/toastStore'
import { Rangoli } from '../components/v2/Rangoli'
import { LampsRow } from '../components/v2/LampsRow'
import { GameTile } from '../components/v2/GameTile'
import { trackEvent } from '../lib/analytics'
import { GAME_META } from '../lib/daily'
import { DayLink } from '../components/v2/DayLink'

export function HubPage() {
  const { bundle, today, error, retry } = useDailyBundle()
  const { search } = useLocation()
  const isPastDay = today !== realTodayString()
  const day = useProgressStore((s) => s.days[today])
  const days = useProgressStore((s) => s.days)
  const showToast = useToastStore((s) => s.show)
  const displayName = useSettingsStore((s) => s.displayName)
  const [supportOpen, setSupportOpen] = useState(false)
  const [notifClosed, setNotifClosed] = useState(false)
  const notifEnabledAt = useInstallStore((s) => s.notifEnableClickedAt)
  // Captured once per mount — dismissing/enabling closes via notifClosed.
  const [notifPermission] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  )
  const [notifSnoozed] = useState(() => {
    const dismissedAt = useInstallStore.getState().notifPromptDismissedAt
    if (!dismissedAt) return false
    return Date.now() - new Date(dismissedAt).getTime() < 7 * 24 * 60 * 60 * 1000
  })

  // The arati moment: first hub visit after completing all base games.
  const [celebrate, setCelebrate] = useState(() => {
    const t = getTodayString()
    const d = useProgressStore.getState().days[t]
    return (
      ALL_GAMES.every((g) => d?.results[g]) &&
      !localStorage.getItem('bhajan-bodh-celebrated-' + t)
    )
  })
  useEffect(() => {
    if (celebrate) {
      localStorage.setItem('bhajan-bodh-celebrated-' + getTodayString(), '1')
      if (useSettingsStore.getState().soundOn) playChime()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // V1 behavior carried over: offer daily reminders after the first
  // completed game — never again once enabled, 7-day snooze on dismiss.
  const notifOpen =
    !notifClosed &&
    !notifEnabledAt &&
    notifPermission === 'default' &&
    !notifSnoozed &&
    Object.keys(day?.results ?? {}).length >= 1

  if (!bundle) {
    return <LoadingOrRetry error={error} retry={retry} label="Loading today's satsang…" />
  }

  const doneCount = bundle.games.filter((g) => day?.results[g]).length
  const totalPoints = dayPoints(day)
  const allDone = doneCount === bundle.games.length
  const heardleDone = Boolean(day?.results['heardle'])
  const lamps = lifetimeLamps({ days })
  const streak = currentStreak(days, today)

  const share = async () => {
    const petals = bundle.games.map((g) => (day?.results[g] ? '🌸' : '🕳️')).join('')
    // Dynamic origin so any deploy (beta or live) shares its own URL.
    const appUrl = window.location.origin + import.meta.env.BASE_URL
    const text = `Bhajan Bodh — ${format(new Date(today + 'T12:00:00'), 'MMM d')}\n${petals}  ${totalPoints} pts 🪔\nPlay today's bhajan games: ${appUrl}`
    trackEvent('share_score')
    try {
      // Prefer a beautiful rangoli image card when the device can share files.
      const blob = await generateShareCard({
        dateLabel: format(new Date(today + 'T12:00:00'), 'EEEE, MMMM d'),
        quote: bundle.quote.text,
        author: bundle.quote.author,
        points: totalPoints,
        petals: bundle.games.length,
        seed: today,
        appUrl,
      })
      if (blob) {
        const file = new File([blob], 'bhajan-bodh-rangoli.png', { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text })
          return
        }
      }
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        showToast('Copied — paste it in WhatsApp 🙏')
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      {isPastDay && (
        <Link to="/" className="rounded-2xl border-2 border-gold bg-gold/10 px-4 py-2.5 text-center text-lg text-turmeric-deep">
          🗓️ Viewing a previous day — tap to return to today
        </Link>
      )}

      {/* Festival takeover banner */}
      {bundle.festival && (
        <div className="rounded-2xl border-2 border-gold bg-maroon px-5 py-4 text-center">
          <p className="font-display text-2xl text-paper">
            {bundle.festival.emoji} {bundle.festival.name}
          </p>
          <p className="mt-1 text-lg leading-snug text-paper/90">{bundle.festival.banner}</p>
        </div>
      )}

      {/* Date + deity chip */}
      <div className="flex items-center justify-between">
        <span className="text-lg text-ink-soft">
          {format(new Date(today + 'T12:00:00'), 'EEEE, MMM d')}
        </span>
        <span className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-lg">
          {bundle.family.emoji} {bundle.family.label} day
        </span>
      </div>

      {/* Quote of the day */}
      <figure className="rounded-2xl border border-line bg-paper px-5 py-4">
        <blockquote className="font-display text-xl leading-snug text-maroon">
          “{bundle.quote.text}”
        </blockquote>
        <figcaption className="mt-1.5 text-base text-ink-soft">— {bundle.quote.author}</figcaption>
      </figure>

      {/* Today's rangoli */}
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper px-5 py-4">
        <Rangoli petals={bundle.games.length} filled={doneCount} seed={today} size={104} />
        <div>
          <p className="font-display text-xl text-ink">Today's rangoli</p>
          <p className="text-lg text-ink-soft">
            {doneCount} of {bundle.games.length} games · {totalPoints} pts
          </p>
          {allDone ? (
            <button
              onClick={share}
              className="mt-2 min-h-12 rounded-full bg-maroon px-5 py-2 text-lg font-semibold text-paper"
            >
              Share 🙏
            </button>
          ) : (
            <p className="mt-1 text-base text-ink-soft">Complete the games to finish it</p>
          )}
        </div>
      </div>

      {/* Game tiles */}
      <div className="grid grid-cols-2 gap-4">
        {bundle.games.map((g) => (
          <GameTile
            key={g}
            to={`/play/${g}${search}`}
            emoji={GAME_META[g].emoji}
            title={GAME_META[g].title}
            subtitle={GAME_META[g].subtitle}
            done={Boolean(day?.results[g])}
            points={day?.results[g]?.points}
          />
        ))}
      </div>

      {/* Weekly lamps */}
      <div className="rounded-2xl border border-line bg-paper px-5 py-4">
        <div className="mb-3 flex items-baseline justify-between">
          <p className="font-display text-xl text-ink">
            This week's lamps
            {streak >= 2 && (
              <span className="ml-2 text-lg font-semibold text-turmeric-deep">🔥 {streak} days</span>
            )}
          </p>
          <p className="text-base text-ink-soft">🪔 {lamps} of 108 Mala</p>
        </div>
        <LampsRow />
      </div>

      {/* Leaderboard */}
      <Link to="/leaderboard" className="flex items-center justify-between rounded-2xl border border-line bg-paper px-5 py-4">
        <span className="font-display text-xl text-ink">🏆 Satsang leaderboard</span>
        <span className="text-lg text-turmeric-deep">→</span>
      </Link>

      {/* Nudge: a name makes the satsang board personal */}
      {doneCount >= 1 && !displayName && (
        <Link to="/leaderboard" className="block rounded-2xl border-2 border-gold bg-paper px-5 py-4">
          <p className="text-lg text-ink">
            🪔 <b>Add your name</b> so your satsang can see you on today's board — you already
            have <b>{totalPoints} points</b> waiting to shine!
          </p>
        </Link>
      )}

      {/* Previous days archive */}
      <Link to="/previous" className="flex items-center justify-between rounded-2xl border border-line bg-paper px-5 py-4">
        <span className="font-display text-xl text-ink">🗓️ Previous days</span>
        <span className="text-lg text-turmeric-deep">→</span>
      </Link>

      {/* Bless the developer (carried over from V1) */}
      <button
        onClick={() => setSupportOpen(true)}
        className="flex items-center justify-between rounded-2xl border border-line bg-paper px-5 py-4 text-left"
      >
        <span className="font-display text-xl text-ink">🙏 Bless the developer</span>
        <span className="text-lg text-turmeric-deep">→</span>
      </button>

      {/* Bhajan of the day */}
      {heardleDone ? (
        <DayLink to="/bhajan" className="rounded-2xl border-2 border-gold bg-paper px-5 py-4 block">
          <p className="text-base uppercase tracking-wide text-ink-soft">Bhajan of the day</p>
          <p className="font-display text-2xl text-maroon">{bundle.bhajan.title}</p>
          <p className="mt-1 text-lg text-turmeric-deep">Listen & sing along →</p>
        </DayLink>
      ) : (
        <DayLink to="/play/heardle" className="rounded-2xl border border-line bg-ivory px-5 py-4 block">
          <p className="text-base uppercase tracking-wide text-ink-soft">Bhajan of the day</p>
          <p className="text-lg text-ink-soft">🔒 Revealed once you guess it — play the melody game first</p>
        </DayLink>
      )}

      <SupportModal open={supportOpen} onClose={() => setSupportOpen(false)} />
      <AnimatePresence>
        {notifOpen && <NotificationPrompt onClose={() => setNotifClosed(true)} />}
      </AnimatePresence>
      <AnimatePresence>
        {celebrate && (
          <Celebration
            petals={bundle.games.length}
            seed={today}
            onDone={() => setCelebrate(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
