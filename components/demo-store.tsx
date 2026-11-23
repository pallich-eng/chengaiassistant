'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clearState, loadState, saveState, type StorageStatus } from '@/lib/storage'
import { createInitialState } from '@/lib/sample-data'
import { getEffectiveStatus } from '@/lib/issues'
import type { DemoState, GeneratedReport, IssueStatus, UploadedFile } from '@/lib/types'

export type UploadResult =
  | { kind: 'added'; file: UploadedFile }
  | { kind: 'duplicate'; existing: UploadedFile }
  | { kind: 'rejected'; message: string }

interface DemoStoreValue {
  state: DemoState | null
  storageStatus: StorageStatus
  addClarification: (issueId: string, newStatus: IssueStatus, explanation: string) => void
  saveReport: (report: GeneratedReport) => 'saved' | 'duplicate'
  resetDemo: () => void
  uploads: UploadedFile[]
  addUpload: (file: File) => Promise<UploadResult>
  removeUpload: (id: string) => void
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null)

const MAX_UPLOAD_BYTES = 1024 * 1024

function makeId(prefix: string) {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(16).slice(2, 10)
  return `${prefix}-${random}`
}

async function hashText(text: string): Promise<string> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    let hash = 5381
    for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
    return `fallback-${(hash >>> 0).toString(16)}-${text.length}`
  }
}

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState | null>(null)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('ok')
  const [uploads, setUploads] = useState<UploadedFile[]>([])

  useEffect(() => {
    const loaded = loadState()
    setState(loaded.state)
    setStorageStatus(loaded.status)
  }, [])

  const commit = useCallback((updater: (prev: DemoState) => DemoState) => {
    setState((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      if (!saveState(next)) setStorageStatus('unavailable')
      return next
    })
  }, [])

  const addClarification = useCallback(
    (issueId: string, newStatus: IssueStatus, explanation: string) => {
      commit((prev) => {
        const issue = prev.issues.find((i) => i.id === issueId)
        if (!issue) return prev
        return {
          ...prev,
          clarifications: [
            ...prev.clarifications,
            {
              id: makeId('UC'),
              issueId,
              recordedAt: new Date().toISOString(),
              previousStatus: getEffectiveStatus(prev, issue),
              newStatus,
              explanation,
            },
          ],
        }
      })
    },
    [commit],
  )

  const saveReport = useCallback(
    (report: GeneratedReport): 'saved' | 'duplicate' => {
      if (state?.reports.some((r) => r.fingerprint === report.fingerprint)) return 'duplicate'
      const snapshot = structuredClone({ ...report, id: makeId('RPT'), savedAt: new Date().toISOString() })
      commit((prev) =>
        prev.reports.some((r) => r.fingerprint === report.fingerprint)
          ? prev
          : { ...prev, reports: [snapshot, ...prev.reports] },
      )
      return 'saved'
    },
    [commit, state],
  )

  const resetDemo = useCallback(() => {
    clearState()
    const fresh = createInitialState()
    setStorageStatus(saveState(fresh) ? 'ok' : 'unavailable')
    setState(fresh)
    setUploads([])
  }, [])

  const addUpload = useCallback(
    async (file: File): Promise<UploadResult> => {
      const isTxtName = file.name.toLowerCase().endsWith('.txt')
      const isTxtType = file.type === '' || file.type === 'text/plain'
      if (!isTxtName || !isTxtType) {
        return {
          kind: 'rejected',
          message: `“${file.name}” is not supported. Only plain text (.txt) files can be uploaded in this prototype.`,
        }
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return { kind: 'rejected', message: `“${file.name}” is larger than 1 MB. Please upload a smaller TXT file.` }
      }
      const text = await file.text()
      if (!text.trim()) {
        return { kind: 'rejected', message: `“${file.name}” is empty.` }
      }
      const hash = await hashText(text)
      const existing = uploads.find((u) => u.hash === hash)
      if (existing) return { kind: 'duplicate', existing }
      const uploaded: UploadedFile = {
        id: makeId('UP'),
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        text,
        hash,
      }
      setUploads((prev) => [uploaded, ...prev])
      return { kind: 'added', file: uploaded }
    },
    [uploads],
  )

  const removeUpload = useCallback((id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id))
  }, [])

  const value = useMemo<DemoStoreValue>(
    () => ({ state, storageStatus, addClarification, saveReport, resetDemo, uploads, addUpload, removeUpload }),
    [state, storageStatus, addClarification, saveReport, resetDemo, uploads, addUpload, removeUpload],
  )

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext)
  if (!ctx) throw new Error('useDemoStore must be used within DemoStoreProvider')
  return ctx
}
