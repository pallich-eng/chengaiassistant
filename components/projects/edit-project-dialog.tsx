'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ProjectForm } from '@/components/projects/project-form'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import type { Project } from '@/lib/types'

/** Pencil button that opens a dialog to edit a project's vessel name, company, start date and photo. */
export function EditProjectDialog({ project, className }: { project: Project; className?: string }) {
  const { language } = usePreferences()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={className}
        aria-label={`${t(language, 'Edit project')}: ${project.vesselName}`}
        title={t(language, 'Edit project')}
      >
        <Pencil className="size-4" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{t(language, 'Edit project')}</DialogTitle>
          <DialogDescription className="text-base">{project.vesselName}</DialogDescription>
        </DialogHeader>
        {open && <ProjectForm project={project} idPrefix={`edit-${project.id}`} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}
