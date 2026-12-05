/**
 * Deterministic PRNG so every user sees the same daily puzzle.
 * Seed with the date string (plus a per-game salt) — same input,
 * same sequence, on every device.
 */
export function hashString(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i)
    h |= 0
  }
  return Math.abs(h)
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededRng(seedStr: string): () => number {
  return mulberry32(hashString(seedStr))
}

export function pickSeeded<T>(items: T[], seedStr: string): T {
  return items[hashString(seedStr) % items.length]
}

/** Days since 2024-01-01, noon-anchored so DST can never shift it. */
export function dayIndexOf(date: string): number {
  const ms = new Date(date + 'T12:00:00').getTime() - new Date('2024-01-01T12:00:00').getTime()
  return Math.round(ms / 86_400_000)
}

/**
 * No-repeat rotation: walks a seeded shuffle of `items` one step per
 * `cycleIndex`, so nothing repeats until the whole list has been used.
 * Deterministic for every device — same seed, same order.
 */
export function rotateSeeded<T>(items: T[], cycleIndex: number, seedStr: string): T {
  const order = shuffleSeeded(items, seededRng(seedStr))
  return order[((cycleIndex % order.length) + order.length) % order.length]
}

export function shuffleSeeded<T>(items: T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
