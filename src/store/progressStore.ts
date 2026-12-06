import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { GameId } from '../lib/daily'

export interface GameResult {
  points: number
  completedAt: string
  /** Gentle timer: how long the game took, revealed only at completion. */
  seconds?: number
}

export interface DayProgress {
  results: Partial<Record<GameId, GameResult>>
  /** Listening to the Bhajan of the Day also lights the day's lamp. */
  listened?: boolean
  /** When the listen happened — lets the streak tell live play from archive backfill. */
  listenedAt?: string
}

interface ProgressState {
  days: Record<string, DayProgress>
  /** Days played in V1, credited toward the 108-lamp Mala. */
  v1Credit: number
  v1LongestStreak: number
  migratedFromV1: boolean
  justMigrated: boolean
  recordResult: (date: string, game: GameId, points: number, seconds?: number) => void
  markListened: (date: string) => void
  ackMigration: () => void
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      days: {},
      v1Credit: 0,
      v1LongestStreak: 0,
      migratedFromV1: false,
      justMigrated: false,

      // First completion locks the score — replays are for joy, not grinding.
      recordResult: (date, game, points, seconds) => {
        const day = get().days[date] ?? { results: {} }
        if (day.results[game]) return
        set({
          days: {
            ...get().days,
            [date]: {
              ...day,
              results: {
                ...day.results,
                [game]: { points, completedAt: new Date().toISOString(), seconds },
              },
            },
          },
        })
      },

      markListened: (date) => {
        const day = get().days[date] ?? { results: {} }
        if (day.listened) return
        set({
          days: {
            ...get().days,
            [date]: { ...day, listened: true, listenedAt: new Date().toISOString() },
          },
        })
      },

      ackMigration: () => set({ justMigrated: false }),
    }),
    {
      name: 'bhajan-bodh-progress',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

/**
 * V2 starts fresh (Sai's call, Jul 2026): V1 streaks are NOT carried into
 * the Mala. This just marks the one-time check as done; V1 data stays
 * untouched in localStorage should we ever want it.
 */
export function migrateFromV1() {
  if (useProgressStore.getState().migratedFromV1) return
  useProgressStore.setState({ migratedFromV1: true, justMigrated: false })
}

export function dayLampLit(day: DayProgress | undefined): boolean {
  if (!day) return false
  return day.listened === true || Object.keys(day.results).length > 0
}

/** Fresh V2 journey: only V2 days count toward the 108 Mala (no V1 credit). */
export function lifetimeLamps(state: Pick<ProgressState, 'days'>): number {
  return Object.values(state.days).filter(dayLampLit).length
}

export function dayPoints(day: DayProgress | undefined): number {
  if (!day) return 0
  return Object.values(day.results).reduce((sum, r) => sum + (r?.points ?? 0), 0)
}

const fmtLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * True when this day was played ON that day (by the device's clock).
 * Playing a past day from the archive still lights its lamp for the
 * Mala, but it must not backfill the 🔥 streak — that one celebrates
 * actually showing up daily.
 */
export function playedOnDate(date: string, day: DayProgress | undefined): boolean {
  if (!day) return false
  const sameDay = (iso: string) => fmtLocal(new Date(iso)) === date
  if (Object.values(day.results).some((r) => r && sameDay(r.completedAt))) return true
  if (day.listenedAt) return sameDay(day.listenedAt)
  // Legacy listens have no timestamp — keep the benefit of the doubt.
  return day.listened === true
}

/**
 * Consecutive days sung, ending today (or yesterday if today is still
 * unplayed). Purely celebratory — nothing is lost when it resets.
 */
export function currentStreak(days: Record<string, DayProgress>, today: string): number {
  const d = new Date(today + 'T12:00:00')
  if (!playedOnDate(fmtLocal(d), days[fmtLocal(d)])) d.setDate(d.getDate() - 1)
  let streak = 0
  while (playedOnDate(fmtLocal(d), days[fmtLocal(d)])) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}
