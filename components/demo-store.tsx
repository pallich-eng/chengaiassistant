'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  clearState,
  freshState,
  loadActiveProjectId,
  loadProjects,
  loadState,
  normalizeState,
  saveActiveProjectId,
  saveProjects,
  saveState,
  type StorageStatus,
} from '@/lib/storage'
import { isFirebaseConfigured } from '@/lib/firebase'
import {
  deleteCloudUpload,
  loadCloudState,
  resetCloud,
  deleteCloudPhoto,
  saveCloudPhoto,
  saveCloudProject,
  saveCloudState,
  saveCloudUpload,
  subscribeCloudState,
  subscribeCloudUploads,
  subscribeProjects,
} from '@/lib/cloud-storage'
import { DEFAULT_PROJECT, makeProjectId, mergeProjects } from '@/lib/projects'
import { removeLocalPhoto, saveLocalPhoto } from '@/lib/photos'
import { getEffectiveStatus } from '@/lib/issues'
import { extractFileText, supportedFile } from '@/lib/file-extract'
import type { DemoState, GeneratedReport, IssueStatus, Project, UploadedFile } from '@/lib/types'

export type UploadResult =
  | { kind: 'added'; file: UploadedFile }
  | { kind: 'duplicate'; existing: UploadedFile }
  | { kind: 'rejected'; message: string }

/** off: Firebase not configured, data stays in this browser only. */
export type CloudStatus = 'off' | 'connecting' | 'synced' | 'error'

export interface NewProjectInput {
  vesselName: string
  company: string
  startDate: string
  /** New photo as a JPEG data URL; null removes the photo; undefined leaves it as it is. */
  photo?: string | null
}

interface DemoStoreValue {
  /** False until this browser's saved projects have been read. */
  ready: boolean
  /** True when the project list (start screen) is shown instead of a project. */
  showProjectList: boolean
  projects: Project[]
  activeProject: Project | null
  selectProject: (id: string | null) => void
  createProject: (input: NewProjectInput) => Project
  updateProject: (id: string, input: NewProjectInput) => void
  /** Data of the active project; null while loading or when no project is open. */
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

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

function makeId(prefix: string) {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(16).slice(2, 10)
  return `${prefix}-${random}`
}

async function hashFile(file: File): Promise<string> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    let hash = 5381
    return `fallback-${file.name}-${file.size}-${file.lastModified}`
  }
}

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [projects, setProjects] = useState<Project[]>([DEFAULT_PROJECT])
  // True once the project list is final enough to tell whether a remembered project still exists.
  const [projectsLoaded, setProjectsLoaded] = useState(false)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [state, setState] = useState<DemoState | null>(null)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('ok')
  const [uploads, setUploads] = useState<UploadedFile[]>([])
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(isFirebaseConfigured ? 'connecting' : 'off')
  // True while the active project's cloud copy is loaded and changes should be written to Firestore.
  const cloudReady = useRef(false)
  // Set by local edits so that only they (not updates from other devices) are written back.
  const pendingCloudSave = useRef(false)
  const projectsRef = useRef(projects)
  projectsRef.current = projects
  const activeIdRef = useRef<string | null>(null)
  activeIdRef.current = activeProjectId

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId],
  )
  const activeKnown = activeProject !== null

  // Projects: read this browser's list, then keep it in sync with the cloud.
  useEffect(() => {
    const local = mergeProjects(loadProjects())
    setProjects(local)
    // Open the project that was open last time; on a first visit, Telford 31.
    setActiveProjectId(loadActiveProjectId() ?? DEFAULT_PROJECT.id)
    setReady(true)
    if (!isFirebaseConfigured) return setProjectsLoaded(true)
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = subscribeProjects(
        (cloud) => {
          // With no project open, the project list is all there is to sync.
          if (!activeIdRef.current) setCloudStatus('synced')
          setProjectsLoaded(true)
          setProjects((prev) => {
            const merged = mergeProjects(prev, cloud)
            saveProjects(merged)
            // Projects created offline in this browser are sent to the cloud once it answers.
            const cloudIds = new Set(cloud.map((p) => p.id))
            merged
              .filter((p) => !cloudIds.has(p.id))
              .forEach((p) => saveCloudProject(p).catch((e) => console.error('Could not save project', e)))
            return merged
          })
        },
        (error) => {
          console.error('Could not load projects from Firebase', error)
          setCloudStatus('error')
          setProjectsLoaded(true)
        },
      )
    } catch (error) {
      console.error('Could not load projects from Firebase', error)
      setCloudStatus('error')
      setProjectsLoaded(true)
    }
    return () => unsubscribe?.()
  }, [])

  // Data of the active project: local copy first, then the cloud copy and live updates.
  useEffect(() => {
    cloudReady.current = false
    pendingCloudSave.current = false
    setState(null)
    setUploads([])
    const project = projectsRef.current.find((p) => p.id === activeProjectId)
    if (!project) return
    const projectId = project.id
    const loaded = loadState(project)
    setState(loaded.state)
    setStorageStatus(loaded.status)
    if (!isFirebaseConfigured) return

    setCloudStatus('connecting')
    let cancelled = false
    const unsubscribers: Array<() => void> = []
    ;(async () => {
      try {
        const cloud = await loadCloudState(projectId)
        if (cancelled) return
        if (cloud) {
          const next = normalizeState(project, cloud)
          setState(next)
          saveState(projectId, next) // keep a local backup copy
        } else {
          // First time this project reaches the cloud: send the data this browser already has.
          await saveCloudState(projectId, loaded.state)
        }
        if (cancelled) return
        cloudReady.current = true
        setCloudStatus('synced')
        const onError = (error: Error) => {
          console.error('Firebase sync stopped, working with local data only', error)
          setCloudStatus('error')
        }
        unsubscribers.push(
          subscribeCloudState(
            projectId,
            (incoming) => {
              const next = normalizeState(project, incoming)
              setState(next)
              saveState(projectId, next)
              setCloudStatus('synced')
            },
            onError,
          ),
          subscribeCloudUploads(projectId, setUploads, onError),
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
    // Re-run when the active project changes or first becomes known (e.g. it arrives from the cloud).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProjectId, activeKnown])

  // Write local edits to Firestore after React has applied them.
  useEffect(() => {
    const projectId = activeIdRef.current
    if (!state || !projectId || !pendingCloudSave.current || !cloudReady.current) return
    pendingCloudSave.current = false
    saveCloudState(projectId, state)
      .then(() => setCloudStatus('synced'))
      .catch((error) => {
        console.error('Could not save to Firebase', error)
        setCloudStatus('error')
      })
  }, [state])

  // A remembered project that no longer exists: open the first one instead.
  useEffect(() => {
    if (projectsLoaded && activeProjectId && !activeKnown) setActiveProjectId(projects[0]?.id ?? null)
  }, [projectsLoaded, activeProjectId, activeKnown, projects])

  /** Opens a project and remembers it for the next visit. null shows the project list (the last project stays remembered). */
  const selectProject = useCallback((id: string | null) => {
    if (id) saveActiveProjectId(id)
    setActiveProjectId(id)
  }, [])

  /** Saves a project record here and in the cloud, and its photo when one is given. */
  const storeProject = useCallback((project: Project, photo: string | null | undefined): Project => {
    let next = project
    if (photo === null) {
      next = { ...project }
      delete next.photoUpdatedAt
      removeLocalPhoto(project.id)
      if (isFirebaseConfigured) deleteCloudPhoto(project.id).catch((e) => console.error('Could not delete photo', e))
    } else if (typeof photo === 'string') {
      const version = new Date().toISOString()
      next = { ...project, photoUpdatedAt: version }
      saveLocalPhoto(project.id, version, photo)
      if (isFirebaseConfigured) saveCloudPhoto(project.id, photo).catch((e) => console.error('Could not save photo', e))
    }
    setProjects((prev) => {
      const merged = mergeProjects(prev, [next])
      saveProjects(merged)
      return merged
    })
    if (isFirebaseConfigured) {
      saveCloudProject(next).catch((error) => console.error('Could not save project to Firebase', error))
    }
    return next
  }, [])

  const createProject = useCallback(
    (input: NewProjectInput): Project => {
      const project = storeProject(
        {
          id: makeProjectId(input.vesselName),
          vesselName: input.vesselName.trim(),
          company: input.company.trim(),
          startDate: input.startDate,
          createdAt: new Date().toISOString(),
        },
        input.photo,
      )
      selectProject(project.id)
      return project
    },
    [selectProject, storeProject],
  )

  const updateProject = useCallback(
    (id: string, input: NewProjectInput) => {
      const existing = projectsRef.current.find((p) => p.id === id)
      if (!existing) return
      storeProject(
        { ...existing, vesselName: input.vesselName.trim(), company: input.company.trim(), startDate: input.startDate },
        input.photo,
      )
    },
    [storeProject],
  )

  const commit = useCallback((updater: (prev: DemoState) => DemoState) => {
    pendingCloudSave.current = true
    setState((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      if (activeIdRef.current && !saveState(activeIdRef.current, next)) setStorageStatus('unavailable')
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
    const project = projectsRef.current.find((p) => p.id === activeIdRef.current)
    if (!project) return
    clearState(project.id)
    const fresh = freshState(project)
    setStorageStatus(saveState(project.id, fresh) ? 'ok' : 'unavailable')
    setState(fresh)
    setUploads([])
    if (cloudReady.current) {
      resetCloud(project.id, fresh).catch((error) => {
        console.error('Could not reset Firebase data', error)
        setCloudStatus('error')
      })
    }
  }, [])

  const addUpload = useCallback(
    async (file: File): Promise<UploadResult> => {
      if (!supportedFile(file)) {
        return {
          kind: 'rejected',
          message: `“${file.name}” is not supported. Choose Word, Excel, Outlook MSG/EML, PDF, JPEG, or TXT.`,
        }
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return { kind: 'rejected', message: `“${file.name}” is larger than 50 MB.` }
      }
      let extraction: Awaited<ReturnType<typeof extractFileText>>
      try {
        extraction = await extractFileText(file)
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'The file could not be read.'
        return { kind: 'rejected', message: `Could not read “${file.name}”: ${detail}` }
      }
      const hash = await hashFile(file)
      const existing = uploads.find((u) => u.hash === hash)
      if (existing) return { kind: 'duplicate', existing }
      let uploaded: UploadedFile = {
        id: makeId('UP'),
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        mimeType: file.type || 'application/octet-stream',
        text: extraction.text,
        hash,
        extractionStatus: extraction.status,
        ...(extraction.note ? { extractionNote: extraction.note } : {}),
      }
      if (cloudReady.current && activeIdRef.current) {
        try {
          uploaded = await saveCloudUpload(activeIdRef.current, uploaded, file)
          setCloudStatus('synced')
        } catch (error) {
          console.error('Could not save the file to private Blob storage', error)
          setCloudStatus('error')
          return { kind: 'rejected', message: `Could not save “${file.name}” to private cloud storage. Check your connection and try again.` }
        }
      }
      setUploads((prev) => [uploaded, ...prev])
      return { kind: 'added', file: uploaded }
    },
    [uploads],
  )

  const removeUpload = useCallback((id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id))
    if (cloudReady.current && activeIdRef.current) {
      deleteCloudUpload(activeIdRef.current, id).catch((error) => {
        console.error('Could not delete the private file from cloud storage', error)
        setCloudStatus('error')
      })
    }
  }, [])

  const value = useMemo<DemoStoreValue>(
    () => ({
      ready,
      showProjectList: ready && activeProjectId === null,
      projects,
      activeProject,
      selectProject,
      createProject,
      updateProject,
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
    [ready, activeProjectId, projects, activeProject, selectProject, createProject, updateProject, state, storageStatus, cloudStatus, addClarification, saveReport, resetDemo, uploads, addUpload, removeUpload],
  )

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext)
  if (!ctx) throw new Error('useDemoStore must be used within DemoStoreProvider')
  return ctx
}
