'use client'

import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  HelpCircle,
  Loader,
  MailQuestion,
  PauseCircle,
  PackageSearch,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import type { AttentionFlag, IssueStatus } from '@/lib/types'

const STATUS_STYLES: Record<IssueStatus, { className: string; Icon: typeof Loader }> = {
  'In Progress': { className: 'bg-status-progress-soft text-status-progress border-status-progress/25', Icon: Loader },
  'Waiting for Spare Parts': {
    className: 'bg-status-waiting-soft text-status-waiting border-status-waiting/30',
    Icon: PackageSearch,
  },
  'On Hold': { className: 'bg-status-waiting-soft text-status-waiting border-status-waiting/30', Icon: PauseCircle },
  Completed: { className: 'bg-status-done-soft text-status-done border-status-done/25', Icon: CheckCircle2 },
  Unknown: { className: 'bg-status-neutral-soft text-status-neutral border-status-neutral/25', Icon: HelpCircle },
}

const pillBase =
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0'

export function StatusBadge({ status, className }: { status: IssueStatus; className?: string }) {
  const { className: styles, Icon } = STATUS_STYLES[status] ?? STATUS_STYLES.Unknown
  const { language } = usePreferences()
  return (
    <span className={cn(pillBase, styles, className)}>
      <Icon aria-hidden="true" />
      {t(language, status)}
    </span>
  )
}

export function FlagBadge({ flag, className }: { flag: AttentionFlag; className?: string }) {
  const Icon = flag === 'Awaiting My Reply' ? MailQuestion : AlertTriangle
  const { language } = usePreferences()
  return (
    <span
      className={cn(pillBase, 'bg-status-attention-soft text-status-attention border-status-attention/25', className)}
    >
      <Icon aria-hidden="true" />
      {t(language, flag)}
    </span>
  )
}

export function UserClarificationBadge({ className }: { className?: string }) {
  const { language } = usePreferences()
  return (
    <span className={cn(pillBase, 'bg-secondary text-secondary-foreground border-border', className)}>
      <CircleDashed aria-hidden="true" />
      {t(language, 'User clarification')}
    </span>
  )
}
