import { describe, it, expect } from 'vitest'
import { dayIndexOf, rotateSeeded } from '../src/lib/seeded'
import festivalsJson from '../public/data/festivals.json'
import bhajansJson from '../public/data/bhajans.json'
import deitiesJson from '../public/data/deities.json'
import type { Bhajan } from '../src/types/bhajan'

const bhajans = bhajansJson as unknown as Bhajan[]
const festivals = festivalsJson as { date: string; tags: string[] }[]
const families = (deitiesJson as {
  weekdayFamilies: Record<string, { tags: string[] }>
}).weekdayFamilies

describe('dayIndexOf', () => {
  it('counts days from the 2024-01-01 epoch', () => {
    expect(dayIndexOf('2024-01-01')).toBe(0)
    expect(dayIndexOf('2024-01-08')).toBe(7)
    expect(dayIndexOf('2024-03-01')).toBe(60) // leap year, across DST
  })

  it('consecutive dates are consecutive indices across month ends', () => {
    expect(dayIndexOf('2026-12-31') + 1).toBe(dayIndexOf('2027-01-01'))
  })
})

describe('rotateSeeded', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

  it('is deterministic', () => {
    expect(rotateSeeded(items, 42, 'seed')).toBe(rotateSeeded(items, 42, 'seed'))
  })

  it('never repeats an item within one full cycle', () => {
    const cycle = Array.from({ length: items.length }, (_, i) =>
      rotateSeeded(items, 100 + i, 'seed'),
    )
    expect(new Set(cycle).size).toBe(items.length)
  })

  it('weekly bhajan rotation covers a small pool with no repeats (the old hash repeated back-to-back weeks)', () => {
    const pool = bhajans.filter((b) => families['6'].tags.includes(b.deity)) // Saturdays
    expect(pool.length).toBeGreaterThan(3)
    const picks = Array.from({ length: pool.length }, (_, week) =>
      rotateSeeded(pool, week, 'rot:bhajan:' + families['6'].tags.join(',')).id,
    )
    expect(new Set(picks).size).toBe(pool.length)
  })
})

describe('festival data', () => {
  it('every festival tag set reaches at least one bhajan', () => {
    for (const f of festivals) {
      const pool = bhajans.filter((b) => f.tags.includes(b.deity))
      expect(pool.length, `${f.date} tags [${f.tags}] match no bhajans`).toBeGreaterThan(0)
    }
  })

  it('festival dates are valid and unique', () => {
    const dates = festivals.map((f) => f.date)
    expect(new Set(dates).size).toBe(dates.length)
    for (const d of dates) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(new Date(d + 'T12:00:00').toString()).not.toBe('Invalid Date')
    }
  })
})
