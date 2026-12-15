import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { deleteObject, ref, uploadBytes } from 'firebase/storage'
import { getDb, getFirebaseStorage } from './firebase'
import { isValidProject, isValidState } from './storage'
import type { DemoState, Project, UploadedFile } from './types'

/**
 * Firestore layout:
 *   projects/{projectId}                     -> Project (vessel name, company, start date)
 *   workspaces/{projectId}                   -> DemoState (sources, events, issues, clarifications, reports)
 *   workspaces/{projectId}/uploads/{id}      -> one uploaded TXT file per document
 */
function db() {
  const instance = getDb()
  if (!instance) throw new Error('Firebase is not configured')
  return instance
}

function workspaceRef(projectId: string) {
  return doc(db(), 'workspaces', projectId)
}

function uploadsRef(projectId: string) {
  return collection(workspaceRef(projectId), 'uploads')
}

function toCloud<T>(value: T) {
  // JSON round-trip drops undefined values and class instances Firestore cannot store.
  return { ...JSON.parse(JSON.stringify(value)), updatedAt: serverTimestamp() }
}

function fromCloud(data: Record<string, unknown> | undefined): DemoState | null {
  if (!data) return null
  const { updatedAt: _ignored, ...rest } = data
  return isValidState(rest) ? rest : null
}

// ---- Projects ----

export function subscribeProjects(
  onChange: (projects: Project[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db(), 'projects'),
    (snap) => {
      onChange(
        snap.docs
          .map((d) => {
            const { updatedAt: _ignored, ...rest } = d.data()
            return rest
          })
          .filter(isValidProject),
      )
    },
    onError,
  )
}

export async function saveCloudProject(project: Project): Promise<void> {
  await setDoc(doc(db(), 'projects', project.id), toCloud(project))
}

// ---- Project data ----

/** Reads a project's data. Returns null when it has not been saved to the cloud yet. */
export async function loadCloudState(projectId: string): Promise<DemoState | null> {
  const snap = await getDoc(workspaceRef(projectId))
  return snap.exists() ? fromCloud(snap.data()) : null
}

export async function saveCloudState(projectId: string, state: DemoState): Promise<void> {
  await setDoc(workspaceRef(projectId), toCloud(state))
}

/** Calls onChange whenever another device (or tab) changes the project's data. */
export function subscribeCloudState(
  projectId: string,
  onChange: (state: DemoState) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    workspaceRef(projectId),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return // our own write echoing back
      const state = fromCloud(snap.data())
      if (state) onChange(state)
    },
    onError,
  )
}

/** Calls onChange with all uploaded files, newest first, whenever the list changes. */
export function subscribeCloudUploads(
  projectId: string,
  onChange: (files: UploadedFile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    uploadsRef(projectId),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return
      onChange(
        snap.docs
          .map((d) => d.data() as UploadedFile)
          .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
      )
    },
    onError,
  )
}

export async function saveCloudUpload(projectId: string, file: UploadedFile, blob: File): Promise<UploadedFile> {
  const storage = getFirebaseStorage()
  if (!storage) throw new Error('Firebase Storage is not configured. Set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.')
  const storagePath = `workspaces/${projectId}/uploads/${file.id}/${encodeURIComponent(file.name)}`
  const fileRef = ref(storage, storagePath)
  await uploadBytes(fileRef, blob, { contentType: file.mimeType || 'application/octet-stream' })
  const cloudFile = { ...file, storagePath }
  try {
    await setDoc(doc(uploadsRef(projectId), file.id), cloudFile)
  } catch (error) {
    await deleteObject(fileRef).catch(() => undefined)
    throw error
  }
  return cloudFile
}

export async function deleteCloudUpload(projectId: string, id: string): Promise<void> {
  const uploadRef = doc(uploadsRef(projectId), id)
  const snap = await getDoc(uploadRef)
  const storagePath = snap.exists() ? snap.data().storagePath : undefined
  if (typeof storagePath === 'string') {
    const storage = getFirebaseStorage()
    if (storage) await deleteObject(ref(storage, storagePath)).catch(() => undefined)
  }
  await deleteDoc(uploadRef)
}

/** Replaces a project's data with fresh data and removes all its uploaded files. */
export async function resetCloud(projectId: string, state: DemoState): Promise<void> {
  const uploads = await getDocs(uploadsRef(projectId))
  const storage = getFirebaseStorage()
  if (storage) {
    await Promise.all(uploads.docs.map(async (upload) => {
      const storagePath = upload.data().storagePath
      if (typeof storagePath === 'string') await deleteObject(ref(storage, storagePath)).catch(() => undefined)
    }))
  }
  const batch = writeBatch(db())
  uploads.forEach((d) => batch.delete(d.ref))
  batch.set(workspaceRef(projectId), toCloud(state))
  await batch.commit()
}

// ---- Vessel photos (one document per project, kept out of the project list so it stays small) ----

export async function loadCloudPhoto(projectId: string): Promise<string | null> {
  const snap = await getDoc(doc(db(), 'projectPhotos', projectId))
  const dataUrl = snap.exists() ? (snap.data().dataUrl as unknown) : null
  return typeof dataUrl === 'string' ? dataUrl : null
}

export async function saveCloudPhoto(projectId: string, dataUrl: string): Promise<void> {
  await setDoc(doc(db(), 'projectPhotos', projectId), { dataUrl, updatedAt: serverTimestamp() })
}

export async function deleteCloudPhoto(projectId: string): Promise<void> {
  await deleteDoc(doc(db(), 'projectPhotos', projectId))
}
