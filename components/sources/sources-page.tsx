'use client'

import { useMemo, useState } from 'react'
import { Search, SearchX } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useDemoStore } from '@/components/demo-store'
import { useSourceViewer } from '@/components/source-viewer'
import { usePreferences } from '@/components/preferences'
import { TxtUpload } from '@/components/sources/txt-upload'
import { formatDemoDate } from '@/lib/format'
import { t } from '@/lib/i18n'

export function SourcesPage() {
  const { state } = useDemoStore()
  const { openSource } = useSourceViewer()
  const { language } = usePreferences()
  const [query, setQuery] = useState('')
  const sources = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    const sorted = [...state.sources].sort((a, b) => a.id.localeCompare(b.id))
    return q
      ? sorted.filter((s) =>
          [s.id, s.subject, s.from, s.to ?? '', s.body, formatDemoDate(s.date)].join(' ').toLowerCase().includes(q),
        )
      : sorted
  }, [state, query])
  if (!state) return null
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t(language, 'Sources')}</h1>
        <p className="text-base text-muted-foreground">
          {t(language, 'Sample emails that support every issue and report conclusion. Source IDs are permanent.')}
        </p>
      </header>
      <section aria-labelledby="sample-sources-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="sample-sources-heading" className="text-lg font-semibold">
            {t(language, 'Sample sources')}{' '}
            <span className="font-normal text-muted-foreground">({state.sources.length})</span>
          </h2>
          <div className="flex flex-col gap-1.5 sm:w-80">
            <label htmlFor="source-search" className="text-sm font-medium">
              {t(language, 'Search sources')}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="source-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(language, 'ID, subject, sender, or text')}
                className="h-10 bg-card pl-9"
              />
            </div>
          </div>
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {t(language, 'Showing')} {sources.length} {t(language, 'sources')}
        </p>
        {sources.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-10 text-center">
            <SearchX className="size-7 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">
              {t(language, 'No sources match')} “{query}”.
            </p>
            <p className="text-sm text-muted-foreground">
              {t(language, 'Try a source ID such as S003, a sender, or a word from the body.')}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {sources.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => openSource(s.id)}
                  className="interactive-card flex w-full flex-col gap-2 rounded-xl border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
                      {s.id}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{formatDemoDate(s.date)}</span>
                    <span className="text-muted-foreground">
                      {t(language, 'From:')} {s.from}
                      {s.to ? ' · ' + t(language, 'To:') + ' ' + s.to : ''}
                    </span>
                  </span>
                  <span className="text-base font-semibold">{s.subject}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{s.body}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <TxtUpload />
    </div>
  )
}
