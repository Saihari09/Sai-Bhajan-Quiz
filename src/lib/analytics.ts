/**
 * Google Analytics 4 event tracking wrapper.
 * Fire-and-forget — silently no-ops if gtag is blocked or not loaded.
 *
 * Events tracked:
 *   game_start        { date }
 *   round_1_correct   { date }
 *   round_2_partial   { date }
 *   round_3_incorrect { date }
 *   game_complete     { date }
 *   share_score       {}
 *   donate_click      {}
 *   install_app       {}
 *   notification_enable {}
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

const GA_ID = 'G-GDTPQTCHB5'

/**
 * Load GA after the app is up instead of competing with first paint.
 * The dataLayer stub queues anything tracked before the script arrives.
 */
export function initAnalytics(): void {
  if (import.meta.env.DEV) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag.js requires the real `arguments` object on the dataLayer — a
    // plain array is silently ignored.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA_ID)

  const inject = () => {
    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
    document.head.appendChild(s)
  }
  if (document.readyState === 'complete') {
    setTimeout(inject, 1500)
  } else {
    window.addEventListener('load', () => setTimeout(inject, 1500), { once: true })
  }
}

export function trackEvent(event: string, date?: string): void {
  try {
    window.gtag?.('event', event, {
      ...(date ? { puzzle_date: date } : {}),
    })
  } catch {
    // Silently ignore — analytics should never break the app
  }
}
