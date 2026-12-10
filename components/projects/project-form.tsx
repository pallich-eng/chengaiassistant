'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { useProjectPhoto } from '@/components/projects/use-project-photo'
import { compressPhoto } from '@/lib/photos'
import { t } from '@/lib/i18n'
import type { Project } from '@/lib/types'

function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * Form for a vessel project: vessel name, company, start date and an optional photo.
 * Without `project` it creates a new project and opens it; with `project` it edits that project.
 */
export function ProjectForm({
  project,
  onDone,
  idPrefix = 'project',
}: {
  project?: Project
  onDone?: () => void
  idPrefix?: string
}) {
  const { createProject, updateProject } = useDemoStore()
  const { language } = usePreferences()
  const currentPhoto = useProjectPhoto(project ?? null)
  const [vesselName, setVesselName] = useState(project?.vesselName ?? '')
  const [company, setCompany] = useState(project?.company ?? '')
  const [startDate, setStartDate] = useState(project?.startDate ?? today())
  // undefined: photo unchanged; null: removed; string: new photo
  const [photo, setPhoto] = useState<string | null | undefined>(undefined)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = photo === undefined ? currentPhoto : photo

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!vesselName.trim() || !company.trim() || !startDate) {
          setError(t(language, 'Please fill in all fields.'))
          return
        }
        if (project) {
          updateProject(project.id, { vesselName, company, startDate, photo })
          toast.success(t(language, 'Project updated.'))
        } else {
          createProject({ vesselName, company, startDate, photo })
          toast.success(t(language, 'Project created.'))
          setVesselName('')
          setCompany('')
          setStartDate(today())
          setPhoto(undefined)
        }
        setError(null)
        onDone?.()
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-vessel`}>{t(language, 'Vessel name')}</Label>
        <Input
          id={`${idPrefix}-vessel`}
          value={vesselName}
          onChange={(e) => setVesselName(e.target.value)}
          placeholder={t(language, 'e.g. MV Atlantic Star')}
          className="h-10"
          maxLength={80}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-company`}>{t(language, 'Company')}</Label>
        <Input
          id={`${idPrefix}-company`}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder={t(language, 'e.g. North Sea Offshore Ltd')}
          className="h-10"
          maxLength={80}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-start`}>{t(language, 'Project start date')}</Label>
        <Input
          id={`${idPrefix}-start`}
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-10"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t(language, 'Vessel photo (optional)')}</span>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-32 w-full rounded-lg border object-cover" />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9"
            disabled={photoBusy}
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            {preview ? t(language, 'Change photo') : t(language, 'Add photo')}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" className="h-9" onClick={() => setPhoto(null)}>
              <Trash2 aria-hidden="true" />
              {t(language, 'Remove photo')}
            </Button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={t(language, 'Add photo')}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setPhotoBusy(true)
            try {
              setPhoto(await compressPhoto(file))
              setError(null)
            } catch {
              setError(t(language, 'This file could not be used as a photo. Please choose a JPG or PNG image.'))
            } finally {
              setPhotoBusy(false)
            }
          }}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-10 self-start px-4" disabled={photoBusy}>
        {project ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
        {project ? t(language, 'Save changes') : t(language, 'Create project')}
      </Button>
    </form>
  )
}
