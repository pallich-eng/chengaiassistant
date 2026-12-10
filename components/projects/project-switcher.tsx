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
import { t } from '@/lib/i18n'
import type { Project } from '@/lib/types'

export function projectName(project: Project, language: 'en' | 'uk'): string {
  return project.isDemo ? t(language, project.vesselName) : project.vesselName
}

export function projectCompany(project: Project, language: 'en' | 'uk'): string {
  return project.isDemo ? t(language, project.company) : project.company
}

/** Sidebar block: which vessel project is open, a list to switch, and a button for a new project. */
export function ProjectSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { projects, activeProject, selectProject } = useDemoStore()
  const { language } = usePreferences()
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-2">
      <label htmlFor="project-select" className="flex items-center gap-1.5 px-1 text-xs font-medium uppercase tracking-wide text-sidebar-foreground/70">
        <Ship className="size-3.5" aria-hidden="true" />
        {t(language, 'Project')}
      </label>
      <select
        id="project-select"
        value={activeProject?.id ?? ''}
        onChange={(e) => {
          selectProject(e.target.value)
          onNavigate?.()
        }}
        className="h-9 w-full rounded-md border border-sidebar-border bg-sidebar px-2 text-sm text-sidebar-foreground"
      >
        {!activeProject && (
          <option value="" disabled>
            {t(language, 'Select project')}
          </option>
        )}
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {projectName(p, language)} · {projectCompany(p, language)}
          </option>
        ))}
      </select>
      <div className="flex gap-1">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button
                variant="ghost"
                className="h-8 flex-1 justify-start gap-1.5 px-2 text-sm text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
        {activeProject && !activeProject.isDemo && (
          <EditProjectDialog
            project={activeProject}
            className="inline-flex h-8 items-center rounded-md px-2 text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          />
        )}
        <Button
          variant="ghost"
          className="h-8 gap-1.5 px-2 text-sm text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
    </div>
  )
}
