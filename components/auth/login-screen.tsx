'use client'

import { Cloud, LockKeyhole, Ship, Smartphone } from 'lucide-react'
import { SeaWaves } from '@/components/sea-waves'
import { DisplayControls } from '@/components/display-controls'
import { GitHubLogo, GoogleLogo, SignInButton } from '@/components/auth/sign-in-buttons'
import { useAuth } from '@/components/auth/auth-provider'
import { InAppBrowserNotice, openInRealBrowser, useInAppBrowser } from '@/components/auth/in-app-browser-notice'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

const POINTS = [
  { Icon: Cloud, key: 'Your vessel projects are kept in the cloud and synced between devices.' },
  { Icon: Smartphone, key: 'Stay signed in after reloading the page, on the PC and on the phone.' },
  { Icon: LockKeyhole, key: 'Access only for people approved by the administrator. Your profile is visible only to you.' },
]

/** Shown instead of the app until the user signs in with Google. */
export function LoginScreen() {
  const { signIn, signingIn, error, pendingLink } = useAuth()
  const { language } = usePreferences()
  const inApp = useInAppBrowser()
  // Google blocks sign-in inside messenger browsers: on Android jump to Chrome, on iPhone follow the hint.
  const googleBlocked = inApp !== null && inApp.platform !== 'android'
  const onGoogle = () => {
    if (inApp && openInRealBrowser(inApp)) return
    signIn('google')
  }
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-sidebar text-sidebar-foreground">
      <div className="flex justify-end p-3 sm:p-4">
        <div className="rounded-lg bg-sidebar-accent/40 px-2 py-1 backdrop-blur">
          <DisplayControls compact />
        </div>
      </div>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-32 pt-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl sm:p-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
              <Ship className="size-8" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Chief Engineers Assistant</h1>
            <p className="text-base text-muted-foreground">
              {t(language, 'Sign in to open your vessel projects, issues and reports.')}
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {inApp && <InAppBrowserNotice info={inApp} />}
            <SignInButton
              logo={<GoogleLogo className="size-5" />}
              label={t(language, signingIn === 'google' ? 'Opening Google…' : 'Sign in with Google')}
              busy={signingIn === 'google'}
              disabled={signingIn !== null || googleBlocked}
              onClick={onGoogle}
              className={pendingLink === 'google' ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : undefined}
            />
            <SignInButton
              logo={<GitHubLogo className="size-5" />}
              label={t(language, signingIn === 'github' ? 'Opening GitHub…' : 'Sign in with GitHub')}
              busy={signingIn === 'github'}
              disabled={signingIn !== null}
              onClick={() => signIn('github')}
            />
            {error && (
              <p
                role="alert"
                className={
                  pendingLink
                    ? 'rounded-lg bg-primary/10 px-3 py-2 text-center text-sm text-foreground'
                    : 'rounded-lg bg-destructive/10 px-3 py-2 text-center text-sm text-destructive'
                }
              >
                {t(language, error)}
              </p>
            )}
          </div>
          <ul className="mt-6 flex flex-col gap-3 border-t pt-5">
            {POINTS.map(({ Icon, key }) => (
              <li key={key} className="flex items-start gap-3 text-sm text-muted-foreground">
                <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{t(language, key)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t(language, 'We only receive your name, email and profile photo from Google or GitHub. Your password stays with them.')}
          </p>
        </div>
      </main>
      <SeaWaves />
    </div>
  )
}
