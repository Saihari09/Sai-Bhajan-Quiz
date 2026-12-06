/**
 * OneSignal push notification integration.
 * Uses the CDN-loaded OneSignalSDK (window.OneSignalDeferred).
 *
 * NOTE: OneSignal v16 ignores serviceWorkerPath in init(). Service worker
 * path for subpath-hosted sites (/Sai-Bhajan-Quiz/) must be configured in
 * the OneSignal dashboard under:
 *   Settings → Push & In-App → Web → Advanced settings → Service workers
 *   "Path to service worker files" = /Sai-Bhajan-Quiz/
 */

const ONESIGNAL_APP_ID = 'd8981f9d-031f-4afb-8158-3e4f557eea5a'

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: OneSignalApi) => void | Promise<void>>
  }
}

interface OneSignalApi {
  init: (config: {
    appId: string
    allowLocalhostAsSecureOrigin?: boolean
  }) => Promise<void>
  Notifications: {
    requestPermission: () => Promise<void>
    permission: boolean
  }
  User?: {
    PushSubscription?: {
      id?: string
      optedIn?: boolean
    }
  }
}

const SDK_URL = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'
let sdkRequested = false

/**
 * Inject the OneSignal SDK on demand. Most visitors never opt in to
 * notifications, so the ~100 KB SDK is not loaded at startup — only when
 * permission is already granted (to keep the subscription fresh) or when
 * the user taps "Enable Notifications".
 */
function loadSdk(): void {
  if (sdkRequested) return
  sdkRequested = true
  const s = document.createElement('script')
  s.src = SDK_URL
  s.defer = true
  document.head.appendChild(s)
}

export function initOneSignal(): void {
  window.OneSignalDeferred = window.OneSignalDeferred || []
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.init({
        appId: ONESIGNAL_APP_ID,
        allowLocalhostAsSecureOrigin: import.meta.env.DEV,
      })
      console.log('[OneSignal] init success')
    } catch (err) {
      console.error('[OneSignal] init failed', err)
    }
  })
  // Already-subscribed devices load the SDK so their subscription stays
  // fresh; everyone else skips the download until they opt in.
  if (hasNotificationPermission()) loadSdk()
}

export function requestNotificationPermission(): void {
  loadSdk()
  window.OneSignalDeferred = window.OneSignalDeferred || []
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.Notifications.requestPermission()
      console.log(
        '[OneSignal] permission requested',
        'subscriptionId:', OneSignal.User?.PushSubscription?.id,
        'optedIn:', OneSignal.User?.PushSubscription?.optedIn,
      )
    } catch (err) {
      console.error('[OneSignal] permission request failed', err)
    }
  })
}

export function hasNotificationPermission(): boolean {
  // Check if Notification API is available
  if (typeof Notification === 'undefined') return false
  return Notification.permission === 'granted'
}

export function isNotificationSupported(): boolean {
  return typeof Notification !== 'undefined' && 'serviceWorker' in navigator
}
