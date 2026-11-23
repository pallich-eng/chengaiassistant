import { AlertTriangle, CircleDot, MailQuestion, PackageSearch } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SummaryCounts } from '@/lib/issues'
import type { AttentionFilter, StatusFilter } from '@/components/overview/issue-filters'

interface CardDef {
  label: string
  value: number
  hint: string
  status: StatusFilter
  attention: AttentionFilter
  Icon: typeof CircleDot
  accent: string
}

export function SummaryCards({
  counts,
  statusFilter,
  attentionFilter,
  onSelect,
}: {
  counts: SummaryCounts
  statusFilter: StatusFilter
  attentionFilter: AttentionFilter
  onSelect: (status: StatusFilter, attention: AttentionFilter) => void
}) {
  const cards: CardDef[] = [
    {
      label: 'Open Issues',
      value: counts.open,
      hint: 'Not completed',
      status: 'open',
      attention: 'all',
      Icon: CircleDot,
      accent: 'text-status-progress bg-status-progress-soft',
    },
    {
      label: 'Waiting for Parts',
      value: counts.waitingForParts,
      hint: 'Status: Waiting for Spare Parts',
      status: 'Waiting for Spare Parts',
      attention: 'all',
      Icon: PackageSearch,
      accent: 'text-status-waiting bg-status-waiting-soft',
    },
    {
      label: 'Awaiting My Reply',
      value: counts.awaitingReply,
      hint: 'Requests addressed to you',
      status: 'all',
      attention: 'Awaiting My Reply',
      Icon: MailQuestion,
      accent: 'text-status-attention bg-status-attention-soft',
    },
    {
      label: 'Source Conflicts',
      value: counts.conflicts,
      hint: 'Sources disagree',
      status: 'all',
      attention: 'conflict',
      Icon: AlertTriangle,
      accent: 'text-status-attention bg-status-attention-soft',
    },
  ]

  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const active = statusFilter === card.status && attentionFilter === card.attention
        return (
          <button
            key={card.label}
            type="button"
            aria-pressed={active}
            onClick={() => (active ? onSelect('all', 'all') : onSelect(card.status, card.attention))}
            className={cn(
              'flex flex-col gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring',
              active && 'border-primary ring-1 ring-primary',
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-muted-foreground">{card.label}</span>
              <span className={cn('rounded-md p-1.5', card.accent)}>
                <card.Icon className="size-4" aria-hidden="true" />
              </span>
            </span>
            <span className="text-3xl font-semibold tabular-nums">{card.value}</span>
            <span className="text-xs text-muted-foreground">{active ? 'Filter applied · click to clear' : card.hint}</span>
          </button>
        )
      })}
    </section>
  )
}
