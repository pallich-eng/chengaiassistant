import { upload } from '@vercel/blob/client'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { getDb, getFirebaseAuth } from './firebase'
import { isValidProject, isValidState } from './storage'
import type { DemoState, Project, UploadedFile } from './types'

/** All account data lives below users/{uid}; it is private to the Firebase account. */
function db() {
  const instance = getDb()
  if (!instance) throw new Error('Firebase is not configured')
  return instance
}

function uid() {
  const userId = getFirebaseAuth()?.currentUser?.uid
  if (!userId) throw new Error('Sign in before syncing your files')
  return userId
}

function userRef() {
  return doc(db(), 'users', uid())
}

function projectsRef() {
  return collection(userRef(), 'projects')
}

function workspaceRef(projectId: string) {
  return doc(userRef(), 'workspaces', projectId)
}

function uploadsRef(projectId: string) {
  return collection(workspaceRef(projectId), 'uploads')
}

/**
 * The user's own uploads of a project. The security rules check ownerUid on every file,
 * and Firestore refuses a list query that does not ask for that same condition.
 */
function myUploadsQuery(projectId: string) {
  return query(uploadsRef(projectId), where('ownerUid', '==', uid()))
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

async function blobRequest(pathname: string, method: 'DELETE') {
  const user = getFirebaseAuth()?.currentUser
  if (!user) throw new Error('Sign in before managing your files')
  const idToken = await user.getIdToken()
  const response = await fetch('/api/blob/delete', {
    method,
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pathname }),
  })
  if (!response.ok) throw new Error('Could not remove the private file from Blob storage')
}

// ---- Projects ----

export function subscribeProjects(
  onChange: (projects: Project[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    projectsRef(),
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
  await setDoc(doc(projectsRef(), project.id), toCloud(project))
}

// ---- Project data ----

/** Reads this user's project data. Returns null before the first cloud save. */
export async function loadCloudState(projectId: string): Promise<DemoState | null> {
  const snap = await getDoc(workspaceRef(projectId))
  return snap.exists() ? fromCloud(snap.data()) : null
}

export async function saveCloudState(projectId: string, state: DemoState): Promise<void> {
  await setDoc(workspaceRef(projectId), toCloud(state))
}

/** Calls onChange when this user's project data changes on another device or tab. */
export function subscribeCloudState(
  projectId: string,
  onChange: (state: DemoState) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    workspaceRef(projectId),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return
      const state = fromCloud(snap.data())
      if (state) onChange(state)
    },
    onError,
  )
}

/** Calls onChange with this user's files, newest first. */
export function subscribeCloudUploads(
  projectId: string,
  onChange: (files: UploadedFile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    myUploadsQuery(projectId),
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

export async function saveCloudUpload(projectId: string, file: UploadedFile, source: File): Promise<UploadedFile> {
  const user = getFirebaseAuth()?.currentUser
  if (!user) throw new Error('Sign in before uploading a file')
  const idToken = await user.getIdToken()
  const storagePath = `users/${user.uid}/workspaces/${projectId}/uploads/${file.id}/${encodeURIComponent(file.name)}`
  const blob = await upload(storagePath, source, {
    access: 'private',
    handleUploadUrl: '/api/blob/upload',
    clientPayload: JSON.stringify({ idToken, projectId }),
    multipart: true,
  })
  const cloudFile = { ...file, ownerUid: user.uid, storagePath: blob.pathname }
  try {
    await setDoc(doc(uploadsRef(projectId), file.id), cloudFile)
  } catch (error) {
    await blobRequest(blob.pathname, 'DELETE').catch(() => undefined)
    throw error
  }
  return cloudFile
}

export async function deleteCloudUpload(projectId: string, id: string): Promise<void> {
  const uploadRef = doc(uploadsRef(projectId), id)
  const snap = await getDoc(uploadRef)
  if (!snap.exists()) return
  const storagePath = snap.data().storagePath
  if (typeof storagePath === 'string') await blobRequest(storagePath, 'DELETE')
  await deleteDoc(uploadRef)
}

/** Replaces this user's project state and removes only this user's uploaded files. */
export async function resetCloud(projectId: string, state: DemoState): Promise<void> {
  const uploads = await getDocs(myUploadsQuery(projectId))
  await Promise.all(
    uploads.docs.map(async (upload) => {
      const storagePath = upload.data().storagePath
      if (typeof storagePath === 'string') await blobRequest(storagePath, 'DELETE')
    }),
  )
  const batch = writeBatch(db())
  uploads.forEach((d) => batch.delete(d.ref))
  batch.set(workspaceRef(projectId), toCloud(state))
  await batch.commit()
}

// ---- Vessel photos ----

export async function loadCloudPhoto(projectId: string): Promise<string | null> {
  const snap = await getDoc(doc(userRef(), 'projectPhotos', projectId))
  const dataUrl = snap.exists() ? (snap.data().dataUrl as unknown) : null
  return typeof dataUrl === 'string' ? dataUrl : null
}

export async function saveCloudPhoto(projectId: string, dataUrl: string): Promise<void> {
  await setDoc(doc(userRef(), 'projectPhotos', projectId), { dataUrl, updatedAt: serverTimestamp() })
}

export async function deleteCloudPhoto(projectId: string): Promise<void> {
  await deleteDoc(doc(userRef(), 'projectPhotos', projectId))
}
