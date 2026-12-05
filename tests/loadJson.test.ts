import { describe, it, expect, vi, beforeEach } from 'vitest'
import { loadJson } from '../src/lib/loadJson'

describe('loadJson', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  it('a failed fetch is not cached — a retry refetches and succeeds', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ fine: true }) })
    vi.stubGlobal('fetch', fetchMock)

    await expect(loadJson('data/retry-case.json')).rejects.toThrow()
    await expect(loadJson('data/retry-case.json')).resolves.toEqual({ fine: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('an HTTP error status rejects instead of parsing garbage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }),
    )
    await expect(loadJson('data/missing-case.json')).rejects.toThrow('HTTP 404')
  })

  it('a success is cached — same promise, one fetch', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ cached: true }) })
    vi.stubGlobal('fetch', fetchMock)

    const a = loadJson('data/cache-case.json')
    const b = loadJson('data/cache-case.json')
    expect(a).toBe(b)
    await a
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
