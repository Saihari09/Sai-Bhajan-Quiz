import { describe, it, expect } from 'vitest'
import bhajansJson from '../public/data/bhajans.json'
import quotesJson from '../public/data/quotes.json'
import deitiesJson from '../public/data/deities.json'
import type { Bhajan } from '../src/types/bhajan'
import {
  blankWord,
  answerLeaksInClue,
  buildAnswerBank,
  generateCrossword,
} from '../src/lib/crossword'

const bhajans = bhajansJson as unknown as Bhajan[]
const quotes = quotesJson as { text: string; author: string }[]
const nameBanks = (deitiesJson as { nameBanks: Record<string, string[]> }).nameBanks
const FAMILY = { label: 'Test', tags: [], emoji: '🪔' }

describe('blankWord', () => {
  it('blanks every occurrence, not just the first', () => {
    expect(blankWord('Sundara Sundara Vinayaka', 'Sundara')).toBe('______ ______ Vinayaka')
  })

  it('matches through punctuation and case', () => {
    expect(blankWord('Rama, rama! Sai Rama', 'Rama')).toBe('______, ______! Sai ______')
  })
})

describe('crossword clues never leak answers', () => {
  // A representative sweep: every 7th bhajan × 3 dates.
  const sample = bhajans.filter((_, i) => i % 7 === 0)
  const seeds = ['2026-12-06', '2027-01-15', '2027-06-01']

  for (const seed of seeds) {
    it(`no self-leaks or missing blanks in the bank (${seed})`, () => {
      for (const b of sample) {
        const bank = buildAnswerBank(b, FAMILY, seed, quotes[3], nameBanks[b.deity])
        for (const e of bank) {
          expect(
            answerLeaksInClue(e.answer, e.clue),
            `"${e.answer}" readable in its own clue: ${e.clue}`,
          ).toBe(false)
          // Every quote-the-source clue must actually contain its blank.
          if (/Complete today's line|bhajan title|today's quote|today's meaning/.test(e.clue)) {
            expect(e.clue, `clue without blank for ${e.answer}: ${e.clue}`).toContain('______')
          }
        }
      }
    })

    it(`no cross-clue leaks among placed entries (${seed})`, () => {
      for (const b of sample) {
        const bank = buildAnswerBank(b, FAMILY, seed, quotes[3], nameBanks[b.deity])
        const puzzle = generateCrossword(bank, seed)
        expect(puzzle.entries.length).toBeGreaterThanOrEqual(5)
        for (const e of puzzle.entries) {
          for (const other of puzzle.entries) {
            if (e === other) continue
            expect(
              answerLeaksInClue(e.answer, other.clue),
              `"${e.answer}" readable in clue for ${other.answer}: ${other.clue}`,
            ).toBe(false)
          }
        }
      }
    })
  }
})
