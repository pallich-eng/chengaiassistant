'use client'

import { useMemo, useState } from 'react'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { OverviewHeader } from '@/components/overview/overview-header'
import { SummaryCards } from '@/components/overview/summary-cards'
import { IssueFilters, type AttentionFilter, type StatusFilter } from '@/components/overview/issue-filters'
import { IssueList } from '@/components/overview/issue-list'
import { PeriodChanges } from '@/components/overview/period-changes'
import { IssueSheet } from '@/components/issue-detail/issue-sheet'
import { RecapDialog } from '@/components/report/recap-dialog'
import {
  getActiveFlags,
  getEffectiveStatus,
  getIssueEvents,
  getPeriodRange,
  getReferenceDate,
  getSummaryCounts,
  isInPeriod,
  isOpen,
  issueExistsBy,
} from '@/lib/issues'
import { t } from '@/lib/i18n'
import type { PeriodKey } from '@/lib/types'

export function OverviewPage() {
  const { state } = useDemoStore()
  const { language, favoriteIds } = usePreferences()
  const [period, setPeriod] = useState<PeriodKey>('last7')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [attentionFilter, setAttentionFilter] = useState<AttentionFilter>('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const [recapOpen, setRecapOpen] = useState(false)
  const referenceDate = state ? getReferenceDate(state) : ''
  const range = useMemo(() => getPeriodRange(period, referenceDate), [period, referenceDate])
  const filteredIssues = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    return state.issues.filter((issue) => {
      if (!issueExistsBy(state, issue, range.end)) return false
      if (favoritesOnly && !favoriteIds.includes(issue.id)) return false
      const status = getEffectiveStatus(state, issue)
      const events = getIssueEvents(state, issue.id)
      const changedInPeriod = events.some((e) => isInPeriod(e.date, range))
      if (!isOpen(status) && !changedInPeriod && period !== 'all') return false
      if (statusFilter === 'open' && !isOpen(status)) return false
      if (statusFilter !== 'all' && statusFilter !== 'open' && status !== statusFilter) return false
      const flags = getActiveFlags(state, issue)
      if (attentionFilter === 'conflict' && !issue.conflict) return false
      if (attentionFilter !== 'all' && attentionFilter !== 'conflict' && !flags.includes(attentionFilter)) return false
      if (!q) return true
      const haystack = [
        issue.equipment,
        issue.title,
        issue.owner ?? 'not specified',
        status,
        ...flags,
        ...events.flatMap((e) => [e.summary, e.sourceId]),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [state, query, statusFilter, attentionFilter, range, period, favoritesOnly, favoriteIds])
  if (!state) return null
  const counts = getSummaryCounts(state, range)
  const hasFilters = query.trim() !== '' || statusFilter !== 'all' || attentionFilter !== 'all' || favoritesOnly
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7">
      <OverviewHeader referenceDate={referenceDate} period={period} onPeriodChange={setPeriod} onGenerateRecap={() => setRecapOpen(true)} />
      <SummaryCards
        counts={counts}
        statusFilter={statusFilter}
        attentionFilter={attentionFilter}
        onSelect={(status, attention) => {
          setStatusFilter(status)
          setAttentionFilter(attention)
        }}
      />
      <section aria-labelledby="issues-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="issues-heading" className="text-lg font-semibold">
            {t(language, 'Issues')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {period === 'all'
              ? t(language, 'All issues in the demo dataset.')
              : `${t(language, 'Open issues, plus issues with source events in')} ${range.rangeLabel}.`}
          </p>
        </div>
        <IssueFilters
          query={query}
          onQueryChange={setQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          attentionFilter={attentionFilter}
          onAttentionFilterChange={setAttentionFilter}
          resultCount={filteredIssues.length}
          favoritesOnly={favoritesOnly}
          onFavoritesOnlyChange={setFavoritesOnly}
        />
        <IssueList
          issues={filteredIssues}
          onSelect={setSelectedIssueId}
          hasFilters={hasFilters}
          onClearFilters={() => {
            setQuery('')
            setStatusFilter('all')
            setAttentionFilter('all')
            setFavoritesOnly(false)
          }}
        />
        <PeriodChanges range={range} onSelectIssue={setSelectedIssueId} />
      </section>
      <IssueSheet issueId={selectedIssueId} onClose={() => setSelectedIssueId(null)} />
      <RecapDialog open={recapOpen} onOpenChange={setRecapOpen} period={period} />
    </div>
  )
}
