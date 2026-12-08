'use client'

import { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

export function StorageNotice() {
  const { storageStatus } = useDemoStore()
  const { language } = usePreferences()
  const [dismissed, setDismissed] = useState<string | null>(null)
  if (storageStatus === 'ok' || dismissed === storageStatus) return null
  const message =
    storageStatus === 'unavailable'
      ? 'Browser storage is unavailable. Demo changes and saved reports will be lost when you reload this page.'
      : 'Saved demo data could not be read and was replaced with fresh sample data.'
  return (
    <div
      role="status"
      className="mb-6 flex items-start gap-3 rounded-lg border border-status-waiting/30 bg-status-waiting-soft px-4 py-3 text-sm text-foreground"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-waiting" aria-hidden="true" />
      <p className="flex-1">{t(language, message)}</p>
      <button
        type="button"
        onClick={() => setDismissed(storageStatus)}
        className="rounded-md p-0.5 text-muted-foreground hover:text-foreground"
        aria-label={t(language, 'Dismiss notice')}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
