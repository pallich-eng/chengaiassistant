'use client'

import { Info, UserPen } from 'lucide-react'
import { SourceLink } from '@/components/source-viewer'
import { usePreferences } from '@/components/preferences'
import { REPORT_DISCLAIMER } from '@/lib/report'
import { formatDemoDate, formatTimestamp } from '@/lib/format'
import { t } from '@/lib/i18n'
import type { GeneratedReport, ReportItem, ReportRef } from '@/lib/types'

function Refs({ refs }: { refs: ReportRef[] }) {
  if (!refs.length) return null
  return (
    <span className="inline-flex flex-wrap gap-1 align-middle">
      {refs.map((ref) =>
        ref.kind === 'source' ? (
          <SourceLink key={ref.id} sourceId={ref.id} />
        ) : (
          <span
            key={ref.id}
            className="inline-flex items-center gap-1 rounded-md border border-dashed bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground"
          >
            <UserPen className="size-3" aria-hidden="true" />
            {ref.label}
          </span>
        ),
      )}
    </span>
  )
}

function Item({ item }: { item: ReportItem }) {
  return (
    <li className="flex flex-col gap-1.5">
      <p className="text-base text-pretty">
        {item.text} <Refs refs={item.refs} />
      </p>
      {item.details && item.details.length > 0 && (
        <ul className="ml-4 flex list-disc flex-col gap-1 pl-4 text-sm text-muted-foreground">
          {item.details.map((d, i) => (
            <li key={i}>
              {d.text} <Refs refs={d.refs} />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function ReportView({ report, savedAt }: { report: GeneratedReport; savedAt?: string }) {
  const { language } = usePreferences()
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t(language, 'Period')}</dt>
          <dd>
            {t(language, report.periodLabel)} · {report.rangeLabel}
          </dd>
          <dt className="text-muted-foreground">{t(language, 'Demo data as of')}</dt>
          <dd>{formatDemoDate(report.referenceDate)}</dd>
          <dt className="text-muted-foreground">{t(language, 'Generated')}</dt>
          <dd>{formatTimestamp(report.generatedAt)}</dd>
          {savedAt && (
            <>
              <dt className="text-muted-foreground">{t(language, 'Saved')}</dt>
              <dd>{formatTimestamp(savedAt)}</dd>
            </>
          )}
        </dl>
        <p className="flex items-start gap-2 rounded-lg bg-status-waiting-soft px-3 py-2 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-status-waiting" aria-hidden="true" />
          {t(language, REPORT_DISCLAIMER)}
        </p>
      </div>
      {report.sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-2.5">
          <h3 className="border-b pb-1.5 font-semibold">
            {t(language, section.title)}{' '}
            <span className="font-normal text-muted-foreground">({section.items.length})</span>
          </h3>
          {section.items.length ? (
            <ul className="flex flex-col gap-3">
              {section.items.map((item, i) => (
                <Item key={i} item={item} />
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">{t(language, section.emptyText)}</p>
          )}
        </section>
      ))}
    </article>
  )
}
