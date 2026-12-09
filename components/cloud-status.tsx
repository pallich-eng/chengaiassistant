'use client'

import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

const LABELS = {
  off: { Icon: HardDrive, text: 'Data saved in this browser only' },
  connecting: { Icon: RefreshCw, text: 'Connecting to Firebase…' },
  synced: { Icon: Cloud, text: 'Synced with Firebase cloud' },
  error: { Icon: CloudOff, text: 'Firebase unavailable · saved locally' },
} as const

export function CloudStatusIndicator() {
  const { cloudStatus } = useDemoStore()
  const { language } = usePreferences()
  const { Icon, text } = LABELS[cloudStatus]
  return (
    <p role="status" className="flex items-center gap-2 px-2 text-sm text-sidebar-foreground/90">
      <Icon
        className={cloudStatus === 'connecting' ? 'size-4 animate-spin' : 'size-4'}
        aria-hidden="true"
      />
      {t(language, text)}
    </p>
  )
}
