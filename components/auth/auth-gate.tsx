'use client'

import { Fragment } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/components/auth/auth-provider'
import { LoginScreen } from '@/components/auth/login-screen'
import { AccessProvider, useAccess } from '@/components/auth/access-provider'
import { AccessScreen } from '@/components/auth/access-screen'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

/**
 * Shows the app only to a signed-in user whom the administrator has approved.
 * Children (the data store) are mounted after approval and re-mounted for another account,
 * so one user's data never leaks into another's session.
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
  return (
    <AccessProvider key={user.uid} user={user}>
      <ApprovedOnly>{children}</ApprovedOnly>
    </AccessProvider>
  )
}

function ApprovedOnly({ children }: { children: React.ReactNode }) {
  const { state } = useAccess()
  if (state === 'admin' || state === 'approved') return <Fragment>{children}</Fragment>
  return <AccessScreen state={state} />
}
