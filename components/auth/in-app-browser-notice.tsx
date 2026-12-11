'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePreferences } from '@/components/preferences'
import { androidBrowserIntent, detectInAppBrowser, type InAppBrowser } from '@/lib/in-app-browser'
import { t } from '@/lib/i18n'

/** Client-only detection of a messenger's built-in browser (null until mounted or when not in-app). */
export function useInAppBrowser(): InAppBrowser | null {
  const [info, setInfo] = useState<InAppBrowser | null>(null)
  useEffect(() => {
    setInfo(detectInAppBrowser(navigator.userAgent))
  }, [])
  return info
}

/** Opens the current page in the phone's real browser (Android). Returns false if not possible. */
export function openInRealBrowser(info: InAppBrowser): boolean {
  if (info.platform !== 'android') return false
  window.location.href = androidBrowserIntent(window.location.href)
  return true
}

/** Hint shown on the login screen inside Telegram, Viber, Instagram and other in-app browsers. */
export function InAppBrowserNotice({ info }: { info: InAppBrowser }) {
  const { language } = usePreferences()
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Clipboard can be blocked in some webviews; the address is shown as text below anyway.
    }
  }

  const appName = info.app ?? t(language, 'this app')
  return (
    <div role="note" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
      <p className="flex items-start gap-2 font-medium text-foreground">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />
        <span>
          {t(language, 'The site is open inside {app}. Google does not allow sign-in here.').replace('{app}', appName)}
        </span>
      </p>
      <p className="mt-2 text-muted-foreground">
        {info.platform === 'ios'
          ? t(language, 'Tap ⋯ or the share icon and choose "Open in Safari". Or copy the link and paste it into Safari.')
          : t(language, 'Tap the button below, or tap ⋮ and choose "Open in browser".')}
      </p>
      <p className="mt-1 text-muted-foreground">{t(language, 'Sign-in with GitHub works here too.')}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {info.platform === 'android' && (
          <Button type="button" className="flex-1" onClick={() => openInRealBrowser(info)}>
            <ExternalLink className="size-4" aria-hidden="true" />
            {t(language, 'Open in Chrome')}
          </Button>
        )}
        <Button type="button" variant="outline" className="flex-1" onClick={copyLink}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {t(language, copied ? 'Link copied' : 'Copy link')}
        </Button>
      </div>
    </div>
  )
}
