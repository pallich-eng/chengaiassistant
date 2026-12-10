'use client'

import { useState } from 'react'
import { LayoutGrid, Plus, Ship } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ProjectForm } from '@/components/projects/project-form'
import { EditProjectDialog } from '@/components/projects/edit-project-dialog'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { formatDemoDate } from '@/lib/format'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { Project } from '@/lib/types'

/** "Company · Started 1 Jan 2005", leaving out an empty company. */
export function projectSubtitle(project: Project, language: 'en' | 'uk'): string {
  return [project.company, `${t(language, 'Started')} ${formatDemoDate(project.startDate)}`]
    .filter(Boolean)
    .join(' · ')
}

/** Sidebar block: the list of vessel projects (the open one highlighted), a new-project button and the project overview. */
export function ProjectSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { projects, activeProject, selectProject } = useDemoStore()
  const { language } = usePreferences()
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-2">
      <div className="flex items-center justify-between gap-1 px-1">
        <h2 id="project-list-heading" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-sidebar-foreground/70">
          <Ship className="size-3.5" aria-hidden="true" />
          {t(language, 'Projects')}
        </h2>
        <Button
          variant="ghost"
          className="h-7 px-1.5 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => {
            selectProject(null)
            onNavigate?.()
          }}
          title={t(language, 'All projects')}
        >
          <LayoutGrid aria-hidden="true" />
          <span className="sr-only">{t(language, 'All projects')}</span>
        </Button>
      </div>
      <ul aria-labelledby="project-list-heading" className="flex max-h-[40dvh] flex-col gap-1 overflow-y-auto">
        {projects.map((p) => {
          const active = p.id === activeProject?.id
          return (
            <li key={p.id} className="group flex items-stretch gap-0.5">
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  selectProject(p.id)
                  onNavigate?.()
                }}
                className={cn(
                  'flex min-w-0 flex-1 flex-col rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sidebar-ring',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                    : 'text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                )}
              >
                <span className={cn('truncate text-sm', active && 'font-semibold')}>{p.vesselName}</span>
                <span className="truncate text-xs text-sidebar-foreground/65">{projectSubtitle(p, language)}</span>
              </button>
              <EditProjectDialog
                project={p}
                className={cn(
                  'inline-flex w-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 transition-opacity hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:opacity-100',
                  active ? 'opacity-100' : 'opacity-60 group-hover:opacity-100',
                )}
              />
            </li>
          )
        })}
      </ul>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              className="h-8 justify-start gap-1.5 px-2 text-sm text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            />
          }
        >
          <Plus aria-hidden="true" />
          {t(language, 'New project')}
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg">{t(language, 'New project')}</DialogTitle>
            <DialogDescription className="text-base">
              {t(
                language,
                'Each project keeps its own issues, sources, files and reports, so vessels and contracts are never mixed.',
              )}
            </DialogDescription>
          </DialogHeader>
          <ProjectForm
            idPrefix="dialog-project"
            onDone={() => {
              setDialogOpen(false)
              onNavigate?.()
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
