import { useCallback, useEffect, useState } from 'react'
import { getDailyBundle, type DailyBundle } from '../lib/daily'
import { loadBhajans } from '../lib/schedule'
import type { Bhajan } from '../types/bhajan'
import { getTodayString } from '../lib/dateUtils'

export function useDailyBundle() {
  const [raw, setRaw] = useState<DailyBundle | null>(null)
  const [bhajans, setBhajans] = useState<Bhajan[]>([])
  const [attempt, setAttempt] = useState(0)
  // Which (day, attempt) failed — error is derived, so starting a retry
  // or rolling to a new day clears it without extra state writes.
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [today, setToday] = useState(getTodayString)

  // Midnight rollover: a PWA resumed the next morning used to keep
  // showing yesterday until the user navigated. Re-check the date when
  // the app comes back to the foreground; a change swaps in the new day
  // (games are keyed on `today`, so they remount cleanly).
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'hidden') return
      const now = getTodayString()
      setToday((prev) => (prev === now ? prev : now))
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([getDailyBundle(today), loadBhajans()])
      .then(([b, all]) => {
        if (!cancelled) {
          setRaw(b)
          setBhajans(all)
        }
      })
      .catch(() => {
        if (!cancelled) setErrorKey(`${today}:${attempt}`)
      })
    return () => {
      cancelled = true
    }
  }, [today, attempt])

  // Never hand out a stale day's bundle (or let a game play it) while
  // the new day loads after rollover.
  const bundle = raw && raw.date === today ? raw : null
  const error = !bundle && errorKey === `${today}:${attempt}`
  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  return { bundle, bhajans, today, error, retry }
}
