'use client'

import { useState } from 'react'
import { Check, Loader2, ShieldCheck, UserX, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/components/auth/auth-provider'
import { useAccess } from '@/components/auth/access-provider'
import { UserAvatar } from '@/components/auth/user-menu'
import { usePreferences } from '@/components/preferences'
import { decideRequest, type AccessDecision, type AccessRequest } from '@/lib/access'
import { t, type Language } from '@/lib/i18n'

const GROUPS: { status: AccessDecision; title: string; empty: string }[] = [
  { status: 'pending', title: 'Waiting for approval', empty: 'No new requests.' },
  { status: 'approved', title: 'Approved', empty: 'Nobody has been approved yet.' },
  { status: 'rejected', title: 'Rejected', empty: 'Nobody has been rejected.' },
]

function formatDateTime(iso: string | null, language: Language) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(language === 'uk' ? 'uk-UA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function providerLabel(provider: string) {
  return provider
    .split(',')
    .map((p) => (p === 'google.com' ? 'Google' : p === 'github.com' ? 'GitHub' : p))
    .join(', ')
}

/** Administrator page: approve or reject people who asked for access. */
export function AccessRequestsPage() {
  const { isAdmin, requests, requestsError } = useAccess()
  const { language } = usePreferences()
  if (!isAdmin) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <ShieldCheck className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">{t(language, 'Only the administrator can open this page.')}</p>
      </div>
    )
  }
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t(language, 'Access requests')}</h1>
        <p className="text-base text-muted-foreground">
          {t(language, 'People can use the site only after you approve them. You can take access away at any time.')}
        </p>
      </header>
      {requestsError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t(language, 'Could not load access requests.')} {requestsError}
        </p>
      )}
      {GROUPS.map(({ status, title, empty }) => {
        const list = requests.filter((r) => r.status === status)
        return (
          <section key={status} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              {t(language, title)}
              <Badge variant={status === 'pending' && list.length ? 'default' : 'secondary'}>{list.length}</Badge>
            </h2>
            {list.length === 0 ? (
              <p className="flex items-center gap-2 rounded-xl border border-dashed bg-card px-4 py-5 text-sm text-muted-foreground">
                <Users className="size-4" aria-hidden="true" />
                {t(language, empty)}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {list.map((request) => (
                  <RequestRow key={request.uid} request={request} />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

function RequestRow({ request }: { request: AccessRequest }) {
  const { user } = useAuth()
  const { language } = usePreferences()
  const [busy, setBusy] = useState<'approved' | 'rejected' | null>(null)
  const decide = async (status: 'approved' | 'rejected') => {
    if (!user) return
    setBusy(status)
    try {
      await decideRequest(request.uid, status, user)
      toast.success(
        t(language, status === 'approved' ? 'Access granted' : request.status === 'approved' ? 'Access taken away' : 'Request rejected'),
      )
    } catch (e) {
      console.error('Could not save the decision', e)
      toast.error(t(language, 'Could not save. Check the connection and try again.'))
    } finally {
      setBusy(null)
    }
  }
  const when =
    request.status === 'pending'
      ? `${t(language, 'Requested')}: ${formatDateTime(request.requestedAt, language)}`
      : `${t(language, request.status === 'approved' ? 'Approved' : 'Rejected')}: ${formatDateTime(request.decidedAt, language)}`
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <UserAvatar name={request.displayName} email={request.email} photoURL={request.photoURL} className="size-10" />
        <div className="min-w-0">
          <p className="truncate font-medium">{request.displayName || request.email || request.uid}</p>
          <p className="truncate text-sm text-muted-foreground">{request.email || '—'}</p>
          <p className="text-xs text-muted-foreground">
            {providerLabel(request.provider)} · {when}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        {request.status !== 'approved' && (
          <Button onClick={() => decide('approved')} disabled={busy !== null}>
            {busy === 'approved' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
            {t(language, 'Approve')}
          </Button>
        )}
        {request.status === 'pending' && (
          <Button variant="outline" onClick={() => decide('rejected')} disabled={busy !== null}>
            {busy === 'rejected' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <X aria-hidden="true" />}
            {t(language, 'Reject')}
          </Button>
        )}
        {request.status === 'approved' && (
          <Button variant="outline" onClick={() => decide('rejected')} disabled={busy !== null}>
            {busy === 'rejected' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UserX aria-hidden="true" />}
            {t(language, 'Take access away')}
          </Button>
        )}
      </div>
    </li>
  )
}
