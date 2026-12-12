'use client'

import { Clock, Loader2, LogOut, RefreshCw, ShieldX, WifiOff } from 'lucide-react'
import { SeaWaves } from '@/components/sea-waves'
import { DisplayControls } from '@/components/display-controls'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/auth/auth-provider'
import { UserAvatar } from '@/components/auth/user-menu'
import type { AccessState } from '@/components/auth/access-provider'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

const SCREENS = {
  pending: {
    Icon: Clock,
    title: 'Waiting for approval',
    text: 'Your request for access has been sent to the administrator. The site will open by itself as soon as it is approved. You can close this page and come back later.',
  },
  rejected: {
    Icon: ShieldX,
    title: 'Access not granted',
    text: 'The administrator has not allowed this account to use the site. If you think this is a mistake, contact the administrator.',
  },
  error: {
    Icon: WifiOff,
    title: 'Could not check access',
    text: 'Check the internet connection and reload the page.',
  },
} as const

/** Shown after sign-in to accounts that the administrator has not approved (yet). */
export function AccessScreen({ state }: { state: Exclude<AccessState, 'admin' | 'approved'> }) {
  const { user, signOut } = useAuth()
  const { language } = usePreferences()
  if (state === 'checking') {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 bg-sidebar text-sidebar-foreground" role="status">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        {t(language, 'Checking access…')}
      </div>
    )
  }
  const { Icon, title, text } = SCREENS[state]
  const name = user?.displayName ?? user?.providerData[0]?.displayName ?? ''
  const email = user?.email ?? user?.providerData[0]?.email ?? ''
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
            <span
              className={
                state === 'rejected'
                  ? 'flex size-16 items-center justify-center rounded-2xl bg-destructive/15 text-destructive'
                  : 'flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg'
              }
            >
              <Icon className="size-8" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">{t(language, title)}</h1>
            <p className="text-base text-muted-foreground">{t(language, text)}</p>
          </div>
          {user && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <UserAvatar name={name} email={email} photoURL={user.photoURL} className="size-10" />
              <div className="min-w-0 text-left">
                <p className="truncate font-medium">{name || email}</p>
                {name && <p className="truncate text-sm text-muted-foreground">{email}</p>}
              </div>
            </div>
          )}
          <div className="mt-6 flex flex-col gap-2">
            {state === 'error' && (
              <Button variant="default" size="lg" onClick={() => window.location.reload()}>
                <RefreshCw aria-hidden="true" />
                {t(language, 'Reload')}
              </Button>
            )}
            <Button variant="outline" size="lg" onClick={() => signOut()}>
              <LogOut aria-hidden="true" />
              {t(language, 'Sign in with another account')}
            </Button>
          </div>
        </div>
      </main>
      <SeaWaves />
    </div>
  )
}
