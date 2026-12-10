'use client'

import { SearchX, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { SourceLink } from '@/components/source-viewer'
import { FlagBadge, StatusBadge, UserClarificationBadge } from '@/components/status-badge'
import { formatDemoDate, formatTimestamp } from '@/lib/format'
import { getActiveFlags, getEffectiveStatus, getIssueSourceIds, getLatestUpdate } from '@/lib/issues'
import { t } from '@/lib/i18n'
import type { DemoState, Issue } from '@/lib/types'

function NotSpecified() {
  const { language } = usePreferences()
  return <span className="text-muted-foreground italic">{t(language, 'Not specified')}</span>
}

function LatestUpdateCell({ state, issue }: { state: DemoState; issue: Issue }) {
  const { language } = usePreferences()
  const update = getLatestUpdate(state, issue)
  if (!update) return <span className="text-muted-foreground">{t(language, 'No updates')}</span>
  if (update.kind === 'clarification')
    return (
      <div className="flex flex-col items-start gap-1">
        <UserClarificationBadge />
        <span className="text-sm">{update.summary}</span>
        <span className="text-xs text-muted-foreground">{formatTimestamp(update.recordedAt)}</span>
      </div>
    )
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-sm text-pretty">{update.summary}</span>
      <span className="text-xs text-muted-foreground">{formatDemoDate(update.date)}</span>
    </div>
  )
}

function FavoriteButton({ issueId }: { issueId: string }) {
  const { language, favoriteIds, toggleFavorite } = usePreferences()
  const saved = favoriteIds.includes(issueId)
  return (
    <button
      type="button"
      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-amber-500 focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={t(language, saved ? 'Remove from favorites' : 'Save to favorites')}
      aria-pressed={saved}
      onClick={(e) => {
        // The desktop table row opens the issue on click; the star must not trigger that.
        e.stopPropagation()
        toggleFavorite(issueId)
      }}
    >
      <Star className={saved ? 'size-4 fill-amber-400 text-amber-500' : 'size-4'} aria-hidden="true" />
    </button>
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
  const { language } = usePreferences()
  if (!state) return null
  if (state.issues.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">{t(language, 'No issues recorded for this project yet.')}</p>
      </div>
    )
  if (issues.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">{t(language, 'No issues match the current search and filters.')}</p>
        <p className="max-w-md text-sm text-muted-foreground">
          {t(language, 'Try a different search term, choose another status, or switch the period to “All Dates”.')}
        </p>
        {hasFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            {t(language, 'Clear search and filters')}
          </Button>
        )}
      </div>
    )
  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-muted text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              {['Equipment / Project', 'Issue', 'Status', 'Owner', 'Due Date', 'Latest Update', 'Sources'].map(
                (label) => (
                  <th scope="col" key={label} className="px-4 py-3">
                    {t(language, label)}
                  </th>
                ),
              )}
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
                    <div className="flex items-start gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelect(issue.id)
                        }}
                        className="rounded-sm text-left text-base font-medium hover:underline"
                      >
                        {issue.title}
                      </button>
                      <FavoriteButton issueId={issue.id} />
                    </div>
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
                  <td className="whitespace-nowrap px-4 py-3.5">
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
            <li key={issue.id} className="interactive-card flex flex-col gap-3 rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm text-muted-foreground">{issue.equipment}</span>
                  <button
                    type="button"
                    onClick={() => onSelect(issue.id)}
                    className="rounded-sm text-left text-base font-semibold hover:underline"
                  >
                    {issue.title}
                  </button>
                </div>
                <FavoriteButton issueId={issue.id} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={status} className="text-xs" />
                {flags.map((f) => (
                  <FlagBadge key={f} flag={f} className="text-xs" />
                ))}
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">{t(language, 'Owner')}</dt>
                <dd>{issue.owner ?? <NotSpecified />}</dd>
                <dt className="text-muted-foreground">{t(language, 'Due Date')}</dt>
                <dd>{issue.dueDate ? formatDemoDate(issue.dueDate) : <NotSpecified />}</dd>
                <dt className="text-muted-foreground">{t(language, 'Latest Update')}</dt>
                <dd>
                  <LatestUpdateCell state={state} issue={issue} />
                </dd>
              </dl>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">{t(language, 'Sources:')}</span>
                {getIssueSourceIds(state, issue.id).map((id) => (
                  <SourceLink key={id} sourceId={id} />
                ))}
              </div>
              <Button variant="outline" onClick={() => onSelect(issue.id)} className="h-9">
                {t(language, 'View details')}
              </Button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
