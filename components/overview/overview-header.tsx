import { FileBarChart, CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PERIODS } from '@/lib/issues'
import { DEMO_REFERENCE_DATE } from '@/lib/sample-data'
import { formatDemoDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import type { PeriodKey } from '@/lib/types'

export function OverviewHeader({
  period,
  onPeriodChange,
  onGenerateRecap,
}: {
  period: PeriodKey
  onPeriodChange: (p: PeriodKey) => void
  onGenerateRecap: () => void
}) {
  const { language } = usePreferences()
  return (
    <header className="flex flex-col gap-5">
      {/* The whole vessel stays visible: the box keeps the photo's own proportions. */}
      <div className="relative flex flex-col gap-4">
        <img
          src="/vessel-header.jpg"
          alt=""
          width={2000}
          height={980}
          className="aspect-[2000/980] h-auto w-full rounded-2xl object-cover"
        />
        {/* On wide screens the title sits on the open sea; on narrow ones it goes under the photo. */}
        <div className="flex flex-col gap-1.5 xl:absolute xl:inset-x-0 xl:top-0 xl:rounded-t-2xl xl:bg-linear-to-b xl:from-slate-950/60 xl:to-transparent xl:p-6 xl:pb-12 xl:text-white xl:[text-shadow:0_1px_3px_rgb(2_6_23/0.8)]">
          <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
            {t(language, 'Operations Overview')}
          </h1>
          <p className="text-base text-muted-foreground text-pretty xl:text-white/95">
            {t(language, 'Open issues, recent changes, and actions requiring your attention.')}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground xl:text-white/90">
            <CalendarDays className="size-4" aria-hidden="true" />
            {t(language, 'Demo data as of')} {formatDemoDate(DEMO_REFERENCE_DATE)}
          </p>
        </div>
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label={t(language, 'Period')}
          className="inline-flex max-w-full self-start rounded-lg border bg-card p-1"
        >
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={period === p.key}
              onClick={() => onPeriodChange(p.key)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                period === p.key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {t(language, p.label)}
            </button>
          ))}
        </div>
        <Button
          size="lg"
          className="h-10 shrink-0 px-4 text-base shadow-sm transition-transform hover:-translate-y-0.5"
          onClick={onGenerateRecap}
        >
          <FileBarChart aria-hidden="true" />
          {t(language, 'Generate Daily Recap')}
        </Button>
      </div>
    </header>
  )
}
