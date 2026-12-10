'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { clearState, loadState, saveState, type StorageStatus } from '@/lib/storage'
import { isFirebaseConfigured } from '@/lib/firebase'
import {
  deleteCloudUpload,
  loadCloudState,
  resetCloud,
  saveCloudState,
  saveCloudUpload,
  subscribeCloudState,
  subscribeCloudUploads,
} from '@/lib/cloud-storage'
import { createInitialState } from '@/lib/sample-data'
import { getEffectiveStatus } from '@/lib/issues'
import type { DemoState, GeneratedReport, IssueStatus, UploadedFile } from '@/lib/types'

export type UploadResult =
  | { kind: 'added'; file: UploadedFile }
  | { kind: 'duplicate'; existing: UploadedFile }
  | { kind: 'rejected'; message: string }

/** off: Firebase not configured, data stays in this browser only. */
export type CloudStatus = 'off' | 'connecting' | 'synced' | 'error'

interface DemoStoreValue {
  state: DemoState | null
  storageStatus: StorageStatus
  cloudStatus: CloudStatus
  addClarification: (issueId: string, newStatus: IssueStatus, explanation: string) => void
  saveReport: (report: GeneratedReport) => 'saved' | 'duplicate'
  resetDemo: () => void
  uploads: UploadedFile[]
  addUpload: (file: File) => Promise<UploadResult>
  removeUpload: (id: string) => void
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null)

// Just under the 1 MiB Firestore document limit, so an upload always fits in one document.
const MAX_UPLOAD_BYTES = 1_000_000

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
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(isFirebaseConfigured ? 'connecting' : 'off')
  // True while the cloud copy is loaded and changes should be written to Firestore.
  const cloudReady = useRef(false)
  // Set by local edits so that only they (not updates from other devices) are written back.
  const pendingCloudSave = useRef(false)

  useEffect(() => {
    const loaded = loadState()
    setState(loaded.state)
    setStorageStatus(loaded.status)
    if (!isFirebaseConfigured) return

    let cancelled = false
    const unsubscribers: Array<() => void> = []
    ;(async () => {
      try {
        const cloud = await loadCloudState()
        if (cancelled) return
        if (cloud) {
          setState(cloud)
          saveState(cloud) // keep a local backup copy
        } else {
          // First run with Firebase: move the data this browser already has to the cloud.
          await saveCloudState(loaded.state)
        }
        if (cancelled) return
        cloudReady.current = true
        setCloudStatus('synced')
        const onError = () => setCloudStatus('error')
        unsubscribers.push(
          subscribeCloudState((next) => {
            setState(next)
            saveState(next)
            setCloudStatus('synced')
          }, onError),
          subscribeCloudUploads(setUploads, onError),
        )
      } catch (error) {
        console.error('Firebase connection failed, working with local data only', error)
        if (!cancelled) setCloudStatus('error')
      }
    })()
    return () => {
      cancelled = true
      unsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }, [])

  // Write local edits to Firestore after React has applied them.
  useEffect(() => {
    if (!state || !pendingCloudSave.current || !cloudReady.current) return
    pendingCloudSave.current = false
    saveCloudState(state)
      .then(() => setCloudStatus('synced'))
      .catch((error) => {
        console.error('Could not save to Firebase', error)
        setCloudStatus('error')
      })
  }, [state])

  const commit = useCallback((updater: (prev: DemoState) => DemoState) => {
    pendingCloudSave.current = true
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
    if (cloudReady.current) {
      resetCloud(fresh).catch((error) => {
        console.error('Could not reset Firebase data', error)
        setCloudStatus('error')
      })
    }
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
      if (cloudReady.current) {
        saveCloudUpload(uploaded).catch((error) => {
          console.error('Could not save the file to Firebase', error)
          setCloudStatus('error')
        })
      }
      return { kind: 'added', file: uploaded }
    },
    [uploads],
  )

  const removeUpload = useCallback((id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id))
    if (cloudReady.current) {
      deleteCloudUpload(id).catch((error) => {
        console.error('Could not delete the file from Firebase', error)
        setCloudStatus('error')
      })
    }
  }, [])

  const value = useMemo<DemoStoreValue>(
    () => ({
      state,
      storageStatus,
      cloudStatus,
      addClarification,
      saveReport,
      resetDemo,
      uploads,
      addUpload,
      removeUpload,
    }),
    [state, storageStatus, cloudStatus, addClarification, saveReport, resetDemo, uploads, addUpload, removeUpload],
  )

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext)
  if (!ctx) throw new Error('useDemoStore must be used within DemoStoreProvider')
  return ctx
}
