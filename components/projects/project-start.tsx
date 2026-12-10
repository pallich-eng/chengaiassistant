'use client'

import { ChevronRight, FlaskConical, Ship } from 'lucide-react'
import { ProjectForm } from '@/components/projects/project-form'
import { EditProjectDialog } from '@/components/projects/edit-project-dialog'
import { SeaWaves } from '@/components/sea-waves'
import { projectCompany, projectName } from '@/components/projects/project-switcher'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { formatDemoDate } from '@/lib/format'
import { t } from '@/lib/i18n'

/** Start screen: shown when no project is open. Lists projects and creates a new one. */
export function ProjectStart() {
  const { projects, selectProject } = useDemoStore()
  const { language } = usePreferences()
  return (
    <div className="relative mx-auto flex max-w-4xl flex-col gap-8 pb-28">
      <SeaWaves color="#1e88c8" className="-z-10 rounded-b-2xl" />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t(language, 'Projects')}</h1>
        <p className="text-base text-muted-foreground">
          {t(language, 'Choose a project to open, or create a new one for your vessel.')}{' '}
          {t(
            language,
            'Each project keeps its own issues, sources, files and reports, so vessels and contracts are never mixed.',
          )}
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="your-projects" className="flex flex-col gap-3">
          <h2 id="your-projects" className="text-lg font-semibold">
            {t(language, 'Your projects')}
          </h2>
          <ul className="flex flex-col gap-2">
            {projects.map((p) => (
              <li key={p.id} className="flex items-stretch gap-1">
                <button
                  type="button"
                  onClick={() => selectProject(p.id)}
                  className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {p.isDemo ? (
                    <FlaskConical className="size-5 shrink-0 text-status-waiting" aria-hidden="true" />
                  ) : (
                    <Ship className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{projectName(p, language)}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {projectCompany(p, language)}
                      {!p.isDemo && ` · ${t(language, 'Started')} ${formatDemoDate(p.startDate)}`}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
                {!p.isDemo && (
                  <EditProjectDialog
                    project={p}
                    className="inline-flex w-10 shrink-0 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="new-project" className="flex flex-col gap-3 rounded-lg border bg-card p-4">
          <h2 id="new-project" className="text-lg font-semibold">
            {t(language, 'New project')}
          </h2>
          <ProjectForm idPrefix="start-project" />
        </section>
      </div>
    </div>
  )
}
