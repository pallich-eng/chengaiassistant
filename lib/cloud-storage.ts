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
import { getDb, WORKSPACE_ID } from './firebase'
import { isValidState } from './storage'
import type { DemoState, UploadedFile } from './types'

/**
 * Firestore layout:
 *   workspaces/{workspaceId}                 -> DemoState (sources, events, issues, clarifications, reports)
 *   workspaces/{workspaceId}/uploads/{id}    -> one uploaded TXT file per document
 */
function workspaceRef() {
  const db = getDb()
  if (!db) throw new Error('Firebase is not configured')
  return doc(db, 'workspaces', WORKSPACE_ID)
}

function uploadsRef() {
  return collection(workspaceRef(), 'uploads')
}

function toCloud(state: DemoState) {
  // JSON round-trip drops undefined values and class instances Firestore cannot store.
  return { ...JSON.parse(JSON.stringify(state)), updatedAt: serverTimestamp() }
}

function fromCloud(data: Record<string, unknown> | undefined): DemoState | null {
  if (!data) return null
  const { updatedAt: _ignored, ...rest } = data
  return isValidState(rest) ? rest : null
}

/** Reads the shared state. Returns null when the workspace does not exist yet. */
export async function loadCloudState(): Promise<DemoState | null> {
  const snap = await getDoc(workspaceRef())
  return snap.exists() ? fromCloud(snap.data()) : null
}

export async function saveCloudState(state: DemoState): Promise<void> {
  await setDoc(workspaceRef(), toCloud(state))
}

/** Calls onChange whenever another device (or tab) changes the shared state. */
export function subscribeCloudState(
  onChange: (state: DemoState) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    workspaceRef(),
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
  onChange: (files: UploadedFile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    uploadsRef(),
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

export async function saveCloudUpload(file: UploadedFile): Promise<void> {
  await setDoc(doc(uploadsRef(), file.id), file)
}

export async function deleteCloudUpload(id: string): Promise<void> {
  await deleteDoc(doc(uploadsRef(), id))
}

/** Replaces the shared state with fresh data and removes all uploaded files. */
export async function resetCloud(state: DemoState): Promise<void> {
  const db = getDb()
  if (!db) return
  const uploads = await getDocs(uploadsRef())
  const batch = writeBatch(db)
  uploads.forEach((d) => batch.delete(d.ref))
  batch.set(workspaceRef(), toCloud(state))
  await batch.commit()
}
