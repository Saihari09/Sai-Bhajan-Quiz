import { describe, it, expect } from 'vitest'
import { currentStreak, playedOnDate, type DayProgress } from '../src/store/progressStore'

/** A result completed at local noon on `date` (i.e. played live that day). */
const liveDay = (date: string): DayProgress => ({
  results: { heardle: { points: 80, completedAt: new Date(date + 'T12:00:00').toISOString() } },
})

/** A past day back-filled from the archive on `playedDate`. */
const backfilled = (playedDate: string): DayProgress => ({
  results: { heardle: { points: 80, completedAt: new Date(playedDate + 'T12:00:00').toISOString() } },
})

describe('playedOnDate', () => {
  it('counts a result completed on that local day', () => {
    expect(playedOnDate('2026-12-04', liveDay('2026-12-04'))).toBe(true)
  })

  it('rejects a result completed on a different day (archive backfill)', () => {
    expect(playedOnDate('2026-12-01', backfilled('2026-12-04'))).toBe(false)
  })

  it('a timestamped listen counts only on its own day', () => {
    const day: DayProgress = { results: {}, listened: true, listenedAt: new Date('2026-12-04T18:00:00').toISOString() }
    expect(playedOnDate('2026-12-04', day)).toBe(true)
    expect(playedOnDate('2026-12-01', day)).toBe(false)
  })

  it('a legacy listen without timestamp keeps the benefit of the doubt', () => {
    expect(playedOnDate('2026-12-01', { results: {}, listened: true })).toBe(true)
  })
})

describe('currentStreak', () => {
  it('counts consecutive live days ending today', () => {
    const days = {
      '2026-12-02': liveDay('2026-12-02'),
      '2026-12-03': liveDay('2026-12-03'),
      '2026-12-04': liveDay('2026-12-04'),
    }
    expect(currentStreak(days, '2026-12-04')).toBe(3)
  })

  it('today still unplayed → streak ends yesterday and is kept', () => {
    const days = {
      '2026-12-02': liveDay('2026-12-02'),
      '2026-12-03': liveDay('2026-12-03'),
    }
    expect(currentStreak(days, '2026-12-04')).toBe(2)
  })

  it('an archive-backfilled gap does NOT bridge the streak', () => {
    const days = {
      '2026-12-01': liveDay('2026-12-01'),
      '2026-12-02': liveDay('2026-12-02'),
      // Dec 3 was missed, then played from Previous Days on Dec 4:
      '2026-12-03': backfilled('2026-12-04'),
      '2026-12-04': liveDay('2026-12-04'),
    }
    expect(currentStreak(days, '2026-12-04')).toBe(1)
  })
})
