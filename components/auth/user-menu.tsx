'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, Link2, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { GitHubLogo, GoogleLogo } from '@/components/auth/sign-in-buttons'
import { useAuth } from '@/components/auth/auth-provider'
import { usePreferences } from '@/components/preferences'
import { t, type Language } from '@/lib/i18n'
import { cn } from '@/lib/utils'

function initials(name: string, email: string) {
  const source = name.trim() || email
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase()
}

export function UserAvatar({
  name,
  email,
  photoURL,
  className,
}: {
  name: string
  email: string
  photoURL?: string | null
  className?: string
}) {
  const [broken, setBroken] = useState(false)
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground ring-2 ring-white/20',
        className,
      )}
    >
      {photoURL && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoURL}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <span aria-hidden="true">{initials(name, email)}</span>
      )}
    </span>
  )
}

function formatDateTime(iso: string | null | undefined, language: Language) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(language === 'uk' ? 'uk-UA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Signed-in user's card: photo, name and email; opens account details with a sign-out button. */
export function UserMenu({ variant = 'sidebar' }: { variant?: 'sidebar' | 'header' }) {
  const { user, profile, signOut } = useAuth()
  const { language } = usePreferences()
  const [signingOut, setSigningOut] = useState(false)
  // Provider used for the current session: google.com or github.com.
  const [method, setMethod] = useState<string | null>(null)
  useEffect(() => {
    if (!user) return
    user
      .getIdTokenResult()
      .then((r) => setMethod(r.signInProvider))
      .catch(() => setMethod(null))
  }, [user])
  if (!user) return null
  const fromProvider = user.providerData.find((p) => p.providerId === method) ?? user.providerData[0]
  const name = user.displayName ?? fromProvider?.displayName ?? profile?.displayName ?? ''
  const email = user.email ?? fromProvider?.email ?? profile?.email ?? ''
  const photoURL = user.photoURL ?? fromProvider?.photoURL ?? profile?.photoURL
  const linked = user.providerData.map((p) => p.providerId)
  const isGitHub = method === 'github.com'

  const rows = [
    { Icon: Mail, label: 'Email', value: email || '—' },
    {
      Icon: Link2,
      label: 'Linked accounts',
      value: (
        <span className="inline-flex items-center gap-2">
          {linked.includes('google.com') && (
            <span className="inline-flex items-center gap-1">
              <GoogleLogo className="size-4" />
              Google
            </span>
          )}
          {linked.includes('github.com') && (
            <span className="inline-flex items-center gap-1">
              <GitHubLogo className="size-4" />
              GitHub
            </span>
          )}
        </span>
      ),
    },
    { Icon: CalendarClock, label: 'Last sign-in', value: formatDateTime(profile?.lastLoginAt ?? user.metadata.lastSignInTime, language) },
    { Icon: UserRound, label: 'Account created', value: formatDateTime(profile?.createdAt ?? user.metadata.creationTime, language) },
  ]

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <Dialog>
      {variant === 'sidebar' ? (
        <DialogTrigger
          render={
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring"
            />
          }
          aria-label={t(language, 'My account')}
        >
          <UserAvatar name={name} email={email} photoURL={photoURL} className="size-9 text-sm" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium text-sidebar-accent-foreground">{name || email}</span>
            {name && <span className="truncate text-xs text-sidebar-foreground/70">{email}</span>}
          </span>
        </DialogTrigger>
      ) : (
        <DialogTrigger
          render={
            <button
              type="button"
              className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          }
          aria-label={t(language, 'My account')}
        >
          <UserAvatar name={name} email={email} photoURL={photoURL} className="size-8 text-xs ring-border" />
        </DialogTrigger>
      )}
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader className="items-center text-center">
          <UserAvatar name={name} email={email} photoURL={photoURL} className="size-20 text-2xl ring-4 ring-primary/15" />
          <DialogTitle className="mt-2 text-lg">{name || email}</DialogTitle>
          <DialogDescription className="flex items-center justify-center gap-1.5 text-sm">
            {isGitHub ? <GitHubLogo className="size-4" /> : <GoogleLogo className="size-4" />}
            {t(language, isGitHub ? 'Signed in with GitHub' : 'Signed in with Google')}
          </DialogDescription>
        </DialogHeader>
        <dl className="flex flex-col divide-y rounded-lg border">
          {rows.map(({ Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 px-3 py-2.5">
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="text-sm text-muted-foreground">{t(language, label)}</dt>
              <dd className="ml-auto truncate text-right text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {t(language, 'Your profile is stored in Firebase and is visible only to you.')}
        </p>
        <DialogFooter className="gap-2 sm:justify-between">
          <DialogClose render={<Button variant="outline" />}>{t(language, 'Close')}</DialogClose>
          <Button variant="destructive" onClick={handleSignOut} disabled={signingOut} className="gap-2">
            <LogOut className="size-4" aria-hidden="true" />
            {t(language, 'Sign out')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
