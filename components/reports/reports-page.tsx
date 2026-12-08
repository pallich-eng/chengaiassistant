'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Copy, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { ReportView } from '@/components/report/report-view'
import { copyReport } from '@/components/report/copy-report'
import { formatTimestamp } from '@/lib/format'
import { cn } from '@/lib/utils'
import { t } from '@/lib/i18n'

export function ReportsPage() {
  const { state } = useDemoStore()
  const { language } = usePreferences()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  if (!state) return null
  const reports = [...state.reports].sort((a, b) => b.savedAt.localeCompare(a.savedAt))
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t(language, 'Report History')}</h1>
        <p className="text-base text-muted-foreground">
          {t(language, 'Saved recaps are immutable snapshots. Later status changes do not rewrite them.')}
        </p>
      </header>
      {reports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <History className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{t(language, 'No saved reports yet.')}</p>
          <p className="text-sm text-muted-foreground">
            {t(language, 'Generate a Daily Recap on the Overview and choose “Save to History”.')}
          </p>
          <Button nativeButton={false} render={<Link href="/" />} className="h-10">
            {t(language, 'Go to Overview')}
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((r) => {
            const expanded = expandedId === r.id
            const panelId = 'report-panel-' + r.id
            return (
              <li key={r.id} className="rounded-xl border bg-card">
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                    className="flex flex-1 items-start gap-3 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <ChevronDown
                      className={cn('mt-1 size-4 shrink-0 transition-transform', expanded && 'rotate-180')}
                      aria-hidden="true"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="font-semibold">
                        {t(language, 'Daily Recap')} · {t(language, r.periodLabel)}{' '}
                        <span className="font-normal text-muted-foreground">({r.rangeLabel})</span>
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {t(language, 'Generated')} {formatTimestamp(r.generatedAt)} · {t(language, 'Saved')}{' '}
                        {formatTimestamp(r.savedAt)}
                      </span>
                    </span>
                  </button>
                  <Button variant="outline" className="h-9 self-start sm:self-auto" onClick={() => copyReport(r)}>
                    <Copy aria-hidden="true" />
                    {t(language, 'Copy Report')}
                  </Button>
                </div>
                {expanded && (
                  <div id={panelId} className="border-t p-4">
                    <ReportView report={r} savedAt={r.savedAt} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
