/**
 * Shared fetch-and-cache for the static data JSONs. Unlike the old
 * per-file loaders this checks res.ok, and a failed fetch is dropped
 * from the cache so a retry actually refetches instead of replaying
 * the failure for the rest of the session.
 */
const cache = new Map<string, Promise<unknown>>()

export function loadJson<T>(name: string): Promise<T> {
  let p = cache.get(name)
  if (!p) {
    p = fetch(import.meta.env.BASE_URL + name).then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${name} (HTTP ${res.status})`)
      return res.json()
    })
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return p as Promise<T>
}
