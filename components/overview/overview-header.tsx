import { FileBarChart, CalendarDays, Ship } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PERIODS } from '@/lib/issues'
import { useDemoStore } from '@/components/demo-store'
import { useProjectPhoto } from '@/components/projects/use-project-photo'
import { SeaWaves } from '@/components/sea-waves'
import { formatDemoDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import type { PeriodKey } from '@/lib/types'

export function OverviewHeader({
  referenceDate,
  period,
  onPeriodChange,
  onGenerateRecap,
}: {
  referenceDate: string
  period: PeriodKey
  onPeriodChange: (p: PeriodKey) => void
  onGenerateRecap: () => void
}) {
  const { language } = usePreferences()
  const { activeProject } = useDemoStore()
  const photo = useProjectPhoto(activeProject)
  return (
    // The photo is decorative; the gradient keeps the white text readable in both themes.
    <header
      className="relative isolate flex min-h-[26rem] flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-slate-900 bg-cover bg-[center_30%] p-4 text-white sm:p-6 lg:min-h-[28rem]"
      style={{
        backgroundImage: photo
          ? `url("${photo}")`
          : 'linear-gradient(160deg, #0b1d3a 0%, #12406b 55%, #1d6a8f 100%)',
      }}
    >
      <SeaWaves className="-z-10" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-b from-slate-950/75 via-slate-950/5 to-slate-950/20"
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1.5 [text-shadow:0_1px_3px_rgb(2_6_23/0.8)]">
          <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
            {t(language, 'Operations Overview')}
          </h1>
          <p className="text-base text-white/90 text-pretty">
            {t(language, 'Open issues, recent changes, and actions requiring your attention.')}
          </p>
          {activeProject && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-white">
              <Ship className="size-4" aria-hidden="true" />
              {activeProject.isDemo ? t(language, activeProject.vesselName) : activeProject.vesselName}
              {' · '}
              {activeProject.isDemo ? t(language, activeProject.company) : activeProject.company}
            </p>
          )}
          <p className="flex items-center gap-1.5 text-sm text-white/85">
            <CalendarDays className="size-4" aria-hidden="true" />
            {t(language, 'Data as of')} {formatDemoDate(referenceDate)}
          </p>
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
      <div
        role="group"
        aria-label={t(language, 'Period')}
        className="inline-flex max-w-full self-start rounded-lg border bg-card p-1 text-card-foreground"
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
    </header>
  )
}
