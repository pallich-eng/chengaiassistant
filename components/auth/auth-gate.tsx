'use client'

import { Fragment } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/components/auth/auth-provider'
import { LoginScreen } from '@/components/auth/login-screen'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

/**
 * Shows the app only to a signed-in user. Children (the data store) are mounted after sign-in
 * and re-mounted for another account, so one user's data never leaks into another's session.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth()
  const { language } = usePreferences()
  if (status === 'disabled') return <>{children}</>
  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 bg-sidebar text-sidebar-foreground" role="status">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        {t(language, 'Checking sign-in…')}
      </div>
    )
  }
  if (status === 'signed-out' || !user) return <LoginScreen />
  return <Fragment key={user.uid}>{children}</Fragment>
}
