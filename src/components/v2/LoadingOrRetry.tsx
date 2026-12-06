interface Props {
  error: boolean
  retry: () => void
  label?: string
}

/**
 * Shared gate for pages waiting on the daily bundle. A failed fetch used
 * to leave an endless "Loading…" — now it says what happened and offers
 * a retry (which actually refetches; failures are never cached).
 */
export function LoadingOrRetry({ error, retry, label }: Props) {
  if (!error) {
    return (
      <div className="flex-1 grid place-items-center text-xl text-ink-soft">
        {label ?? 'Loading…'}
      </div>
    )
  }
  return (
    <div className="flex-1 grid place-items-center px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="text-4xl" aria-hidden>
          📿
        </p>
        <p className="text-xl font-semibold text-ink">Couldn't load today's satsang</p>
        <p className="text-lg leading-snug text-ink-soft">
          Please check your connection, then try again.
        </p>
        <button
          onClick={retry}
          className="mt-1 min-h-12 rounded-full bg-turmeric-deep px-8 py-3 text-lg font-semibold text-paper"
        >
          Try again 🙏
        </button>
      </div>
    </div>
  )
}
