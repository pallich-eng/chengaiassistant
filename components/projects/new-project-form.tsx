'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** Form for a new vessel project: vessel name, company and start date. Opens the project when created. */
export function NewProjectForm({ onCreated, idPrefix = 'new-project' }: { onCreated?: () => void; idPrefix?: string }) {
  const { createProject } = useDemoStore()
  const { language } = usePreferences()
  const [vesselName, setVesselName] = useState('')
  const [company, setCompany] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [error, setError] = useState<string | null>(null)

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
        createProject({ vesselName, company, startDate })
        toast.success(t(language, 'Project created.'))
        setVesselName('')
        setCompany('')
        setStartDate(today())
        setError(null)
        onCreated?.()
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
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-10 self-start px-4">
        <Plus aria-hidden="true" />
        {t(language, 'Create project')}
      </Button>
    </form>
  )
}
