import { SourceLink } from '@/components/source-viewer'
import { formatDemoDate } from '@/lib/format'
import type { EventKind, SourceEvent } from '@/lib/types'

const KIND_LABELS: Record<EventKind, string> = {
  reported: 'Reported',
  planned: 'Planned · not confirmed',
  claimed: 'Claimed by sender',
  disputed: 'Disputed',
  request: 'Request to you',
  completed: 'Reported complete',
  observed: 'Observed',
}

export function IssueTimeline({ events }: { events: SourceEvent[] }) {
  if (!events.length) return <p className="text-muted-foreground">No source events.</p>
  return (
    <ol className="flex flex-col">
      {events.map((event, index) => (
        <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < events.length - 1 && (
            <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden="true" />
          )}
          <span className="relative mt-1.5 size-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <time className="font-medium tabular-nums">{formatDemoDate(event.date)}</time>
              <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                {KIND_LABELS[event.kind]}
              </span>
              <SourceLink sourceId={event.sourceId} excerpt={event.excerpt} />
            </div>
            <p className="text-base text-pretty">{event.summary}</p>
            <blockquote className="border-l-2 pl-3 text-sm text-muted-foreground">&ldquo;{event.excerpt}&rdquo;</blockquote>
          </div>
        </li>
      ))}
    </ol>
  )
}
