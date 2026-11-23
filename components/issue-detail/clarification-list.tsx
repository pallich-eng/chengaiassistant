import { UserClarificationBadge } from '@/components/status-badge'
import { formatTimestamp } from '@/lib/format'
import type { UserClarification } from '@/lib/types'

export function ClarificationList({ clarifications }: { clarifications: UserClarification[] }) {
  if (!clarifications.length) {
    return (
      <p className="text-sm text-muted-foreground">
        None recorded. The status shown is derived from the sources.
      </p>
    )
  }
  return (
    <ol className="flex flex-col gap-2">
      {[...clarifications].reverse().map((c) => (
        <li key={c.id} className="flex flex-col gap-1.5 rounded-lg border border-dashed bg-secondary/50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <UserClarificationBadge className="text-xs" />
            <time dateTime={c.recordedAt} className="text-sm text-muted-foreground">
              {formatTimestamp(c.recordedAt)}
            </time>
          </div>
          <p className="text-sm">
            Status changed from <strong>{c.previousStatus}</strong> to <strong>{c.newStatus}</strong>
          </p>
          <p className="text-base">&ldquo;{c.explanation}&rdquo;</p>
        </li>
      ))}
    </ol>
  )
}
