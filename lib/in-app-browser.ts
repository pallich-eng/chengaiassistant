/**
 * Detects browsers built into messengers and social apps (Telegram, Viber, WhatsApp,
 * Instagram, Facebook, …). Google refuses to sign in inside them ("disallowed_useragent"),
 * so the login screen offers to open the site in the phone's real browser.
 */

export type InAppBrowser = {
  /** App name if known, e.g. "Telegram". */
  app: string | null
  platform: 'android' | 'ios' | 'other'
}

const APPS: Array<[RegExp, string]> = [
  [/Telegram/i, 'Telegram'],
  [/Viber/i, 'Viber'],
  [/WhatsApp/i, 'WhatsApp'],
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB|FBIOS/i, 'Facebook'],
  [/MessengerForiOS|Messenger\//i, 'Messenger'],
  [/Line\//i, 'LINE'],
  [/MicroMessenger/i, 'WeChat'],
  [/TikTok|musical_ly|Bytedance/i, 'TikTok'],
  [/Snapchat/i, 'Snapchat'],
  [/LinkedInApp/i, 'LinkedIn'],
]

export function detectInAppBrowser(ua: string): InAppBrowser | null {
  const platform: InAppBrowser['platform'] = /Android/i.test(ua)
    ? 'android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'ios'
      : 'other'
  const match = APPS.find(([re]) => re.test(ua))
  if (match) return { app: match[1], platform }
  // Generic Android WebView: "; wv)" in the UA.
  if (platform === 'android' && /; wv\)/.test(ua)) return { app: null, platform }
  // Generic iOS WebView: no "Safari/" token (real Safari, Chrome and Firefox on iOS all have it).
  if (platform === 'ios' && /AppleWebKit/i.test(ua) && !/Safari\//i.test(ua)) return { app: null, platform }
  return null
}

/** Android link that opens the given https URL in Chrome (or the default browser if Chrome is missing). */
export function androidBrowserIntent(url: string): string {
  const u = new URL(url)
  const rest = `${u.host}${u.pathname}${u.search}`
  return `intent://${rest}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`
}

/**
 * True on phones, tablets and in-app browsers: there sign-in goes to the provider's page in the
 * same tab (redirect) instead of a popup, because a popup opens as a separate tab or even another
 * browser and loses the sign-in state.
 */
export function prefersRedirect(ua: string, maxTouchPoints = 0): boolean {
  if (detectInAppBrowser(ua)) return true
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true
  // iPadOS reports itself as a Mac with a touch screen.
  return /Macintosh/i.test(ua) && maxTouchPoints > 1
}
