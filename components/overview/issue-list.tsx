'use client'

import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { SourceLink } from '@/components/source-viewer'
import { FlagBadge, StatusBadge, UserClarificationBadge } from '@/components/status-badge'
import { formatDemoDate, formatTimestamp } from '@/lib/format'
import { getActiveFlags, getEffectiveStatus, getIssueSourceIds, getLatestUpdate } from '@/lib/issues'
import type { DemoState, Issue } from '@/lib/types'

function NotSpecified() {
  return <span className="text-muted-foreground italic">Not specified</span>
}

function LatestUpdateCell({ state, issue }: { state: DemoState; issue: Issue }) {
  const update = getLatestUpdate(state, issue)
  if (!update) return <span className="text-muted-foreground">No updates</span>
  if (update.kind === 'clarification') {
    return (
      <div className="flex flex-col items-start gap-1">
        <UserClarificationBadge />
        <span className="text-sm">{update.summary}</span>
        <span className="text-xs text-muted-foreground">{formatTimestamp(update.recordedAt)}</span>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-sm text-pretty">{update.summary}</span>
      <span className="text-xs text-muted-foreground">{formatDemoDate(update.date)}</span>
    </div>
  )
}

export function IssueList({
  issues,
  onSelect,
  hasFilters,
  onClearFilters,
}: {
  issues: Issue[]
  onSelect: (id: string) => void
  hasFilters: boolean
  onClearFilters: () => void
}) {
  const { state } = useDemoStore()
  if (!state) return null

  if (issues.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No issues match the current search and filters.</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Try a different search term, choose another status, or switch the period to &ldquo;All Demo Dates&rdquo;.
        </p>
        {hasFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            Clear search and filters
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">Equipment / Project</th>
              <th scope="col" className="px-4 py-3">Issue</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Owner</th>
              <th scope="col" className="px-4 py-3">Due Date</th>
              <th scope="col" className="px-4 py-3">Latest Update</th>
              <th scope="col" className="px-4 py-3">Sources</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {issues.map((issue) => {
              const status = getEffectiveStatus(state, issue)
              const flags = getActiveFlags(state, issue)
              return (
                <tr
                  key={issue.id}
                  className="cursor-pointer align-top transition-colors hover:bg-accent/50"
                  onClick={() => onSelect(issue.id)}
                >
                  <td className="px-4 py-3.5 text-muted-foreground">{issue.equipment}</td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelect(issue.id)
                      }}
                      className="rounded-sm text-left text-base font-medium text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {issue.title}
                    </button>
                    {flags.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {flags.map((f) => (
                          <FlagBadge key={f} flag={f} className="text-xs" />
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={status} className="text-xs" />
                  </td>
                  <td className="px-4 py-3.5">{issue.owner ?? <NotSpecified />}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {issue.dueDate ? formatDemoDate(issue.dueDate) : <NotSpecified />}
                  </td>
                  <td className="max-w-64 px-4 py-3.5">
                    <LatestUpdateCell state={state} issue={issue} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {getIssueSourceIds(state, issue.id).map((id) => (
                        <SourceLink key={id} sourceId={id} />
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {issues.map((issue) => {
          const status = getEffectiveStatus(state, issue)
          const flags = getActiveFlags(state, issue)
          return (
            <li key={issue.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">{issue.equipment}</span>
                <button
                  type="button"
                  onClick={() => onSelect(issue.id)}
                  className="rounded-sm text-left text-base font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {issue.title}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={status} className="text-xs" />
                {flags.map((f) => (
                  <FlagBadge key={f} flag={f} className="text-xs" />
                ))}
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Owner</dt>
                <dd>{issue.owner ?? <NotSpecified />}</dd>
                <dt className="text-muted-foreground">Due</dt>
                <dd>{issue.dueDate ? formatDemoDate(issue.dueDate) : <NotSpecified />}</dd>
                <dt className="text-muted-foreground">Latest</dt>
                <dd>
                  <LatestUpdateCell state={state} issue={issue} />
                </dd>
              </dl>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Sources:</span>
                {getIssueSourceIds(state, issue.id).map((id) => (
                  <SourceLink key={id} sourceId={id} />
                ))}
              </div>
              <Button variant="outline" onClick={() => onSelect(issue.id)} className="h-9">
                View details
              </Button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
