import { Search, Star } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ATTENTION_FLAGS, ISSUE_STATUSES, type AttentionFlag, type IssueStatus } from '@/lib/types'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

export type StatusFilter = 'all' | 'open' | IssueStatus

export type AttentionFilter = 'all' | 'conflict' | AttentionFlag

export const selectClassName =
  'h-10 rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function IssueFilters({
  query,
  onQueryChange,
  statusFilter,
  onStatusFilterChange,
  attentionFilter,
  onAttentionFilterChange,
  resultCount,
  favoritesOnly,
  onFavoritesOnlyChange,
}: {
  query: string
  onQueryChange: (v: string) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (v: StatusFilter) => void
  attentionFilter: AttentionFilter
  onAttentionFilterChange: (v: AttentionFilter) => void
  resultCount: number
  favoritesOnly: boolean
  onFavoritesOnlyChange: (v: boolean) => void
}) {
  const { language } = usePreferences()
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor="issue-search" className="text-sm font-medium">
          {t(language, 'Search')}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="issue-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t(language, 'Equipment, issue, owner, or source ID')}
            className="h-10 bg-card pl-9"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status-filter" className="text-sm font-medium">
            {t(language, 'Status')}
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as StatusFilter)}
            className={selectClassName}
          >
            <option value="all">{t(language, 'All statuses')}</option>
            <option value="open">{t(language, 'All open')}</option>
            {ISSUE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(language, s)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="attention-filter" className="text-sm font-medium">
            {t(language, 'Attention')}
          </label>
          <select
            id="attention-filter"
            value={attentionFilter}
            onChange={(e) => onAttentionFilterChange(e.target.value as AttentionFilter)}
            className={selectClassName}
          >
            <option value="all">{t(language, 'Any')}</option>
            {ATTENTION_FLAGS.map((f) => (
              <option key={f} value={f}>
                {t(language, f)}
              </option>
            ))}
            <option value="conflict">{t(language, 'Source conflict')}</option>
          </select>
        </div>
        <Button
          type="button"
          variant={favoritesOnly ? 'default' : 'outline'}
          aria-pressed={favoritesOnly}
          onClick={() => onFavoritesOnlyChange(!favoritesOnly)}
          className="h-10 self-end"
        >
          <Star className="size-4" aria-hidden="true" />
          {t(language, 'Favorites only')}
        </Button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {t(language, 'Showing')} {resultCount} {t(language, 'issues')}
      </p>
    </div>
  )
}
