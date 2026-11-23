'use client'

import { useDemoStore } from '@/components/demo-store'
import { SourceLink } from '@/components/source-viewer'
import { formatDemoDate } from '@/lib/format'
import { getEventsInPeriod, type PeriodRange } from '@/lib/issues'

export function PeriodChanges({
  range,
  onSelectIssue,
}: {
  range: PeriodRange
  onSelectIssue: (id: string) => void
}) {
  const { state } = useDemoStore()
  if (!state) return null
  const events = getEventsInPeriod(state, range).reverse()
  const issuesById = new Map(state.issues.map((i) => [i.id, i]))

  return (
    <section aria-labelledby="changes-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="changes-heading" className="text-lg font-semibold">
          Changes During This Period
        </h2>
        <p className="text-sm text-muted-foreground">Source events dated {range.rangeLabel}, newest first.</p>
      </div>
      {events.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-card px-4 py-6 text-center text-muted-foreground">
          No source events are dated within this period.
        </p>
      ) : (
        <ol className="divide-y rounded-xl border bg-card">
          {events.map((event) => {
            const issue = issuesById.get(event.issueId)
            return (
              <li key={event.id} className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums sm:w-36">
                  {formatDemoDate(event.date)}
                </span>
                <div className="flex flex-1 flex-col gap-1">
                  {issue && (
                    <button
                      type="button"
                      onClick={() => onSelectIssue(issue.id)}
                      className="self-start rounded-sm text-left text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {issue.equipment} — {issue.title}
                    </button>
                  )}
                  <p className="text-base text-pretty">{event.summary}</p>
                </div>
                <SourceLink sourceId={event.sourceId} excerpt={event.excerpt} className="self-start" />
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
