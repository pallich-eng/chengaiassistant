'use client'

import { useRef, useState } from 'react'
import { AlertCircle, Copy, FileText, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { formatBytes, formatTimestamp } from '@/lib/format'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Notice = { tone: 'error' | 'info'; text: string }

export const UPLOAD_NOTICE =
  'Up to 50 MB per file. TXT, EML, DOCX and XLSX text can be extracted; MSG, PDF, JPEG, and older Office files are stored but need a later parser or OCR step. Use fictional or approved anonymized content.'

export function TxtUpload() {
  const { uploads, addUpload, removeUpload, cloudStatus } = useDemoStore()
  const { language } = usePreferences()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const [previewId, setPreviewId] = useState<string | null>(null)

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return
    const next: Notice[] = []
    for (const file of Array.from(files)) {
      const result = await addUpload(file)
      if (result.kind === 'rejected') next.push({ tone: 'error', text: `${file.name}: ${result.message}` })
      else if (result.kind === 'duplicate')
        next.push({
          tone: 'info',
          text: `${file.name}: Duplicate — identical text was already uploaded as “${result.existing.name}”. It was not added again.`,
        })
      else setPreviewId(result.file.id)
    }
    setNotices(next)
    if (inputRef.current) inputRef.current.value = ''
  }

  const preview = uploads.find((u) => u.id === previewId)

  return (
    <section aria-labelledby="upload-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="upload-heading" className="text-lg font-semibold">
          {t(language, 'Upload files')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {cloudStatus === 'synced'
            ? t(language, 'Original files are saved in private Vercel Blob storage. Extracted text and file details are private to your account.')
            : t(language, 'Files are handled in this browser and kept in memory for this session only.')}{' '}
          {t(language, 'Extracted text is available for review; files are not yet included in reports.')}
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-xl border-2 border-dashed bg-card px-6 py-8 text-center transition-colors',
          dragging && 'border-primary bg-accent',
        )}
      >
        <Upload className="size-7 text-muted-foreground" aria-hidden="true" />
        <p className="text-base">{t(language, 'Drag files here, or')}</p>
        <Button variant="outline" className="h-10" onClick={() => inputRef.current?.click()}>
          {t(language, 'Choose files')}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.eml,.msg,.pdf,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,text/plain,message/rfc822,application/pdf,image/jpeg,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <p className="max-w-lg text-sm text-muted-foreground">{t(language, UPLOAD_NOTICE)}</p>
      </div>

      <div role="status" aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {notices.map((n, i) => (
          <p
            key={i}
            className={cn(
              'flex items-start gap-2 rounded-lg px-3 py-2 text-sm',
              n.tone === 'error' ? 'bg-status-attention-soft text-foreground' : 'bg-status-waiting-soft text-foreground',
            )}
          >
            {n.tone === 'error' ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-status-attention" aria-hidden="true" />
            ) : (
              <Copy className="mt-0.5 size-4 shrink-0 text-status-waiting" aria-hidden="true" />
            )}
            {n.text}
          </p>
        ))}
      </div>

      {uploads.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <ul className="flex flex-col gap-2" aria-label={t(language, 'Uploaded files')}>
            {uploads.map((u) => (
              <li
                key={u.id}
                className={cn(
                  'flex items-start gap-2 rounded-lg border bg-card p-3',
                  previewId === u.id && 'border-primary ring-1 ring-primary',
                )}
              >
                <button
                  type="button"
                  onClick={() => setPreviewId(u.id)}
                  aria-pressed={previewId === u.id}
                  className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="flex max-w-full items-center gap-1.5 text-sm font-medium">
                    <FileText className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{u.name}</span>
                  </span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {t(language, 'Uploaded · Not analyzed')}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatBytes(u.size)} · {formatTimestamp(u.uploadedAt)}
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    removeUpload(u.id)
                    if (previewId === u.id) setPreviewId(null)
                  }}
                  aria-label={`Remove ${u.name}`}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="min-w-0 rounded-lg border bg-card">
            {preview ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
                  <span className="truncate text-sm font-medium">{preview.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{t(language, 'Preview · Uploaded · Not analyzed')}</span>
                </div>
                <pre className="max-h-96 overflow-auto p-4 font-mono text-sm whitespace-pre-wrap break-words">
                  {preview.text || preview.extractionNote || '(This file has no extractable text in this prototype.)'}
                </pre>
              </>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">{t(language, 'Select an uploaded file to preview its text.')}</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
