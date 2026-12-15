import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { getDb } from './firebase'

/**
 * Access to the site is granted by the administrator.
 *
 * - accessRequests/{uid}: one request per account. Created automatically (status "pending") on the
 *   first sign-in; only the administrator can change the status to "approved" or "rejected".
 * - admins/{email}: administrators. Added by hand in the Firebase console (document id = email).
 *
 * Firestore rules let only approved users and administrators read or change site data.
 */
export type AccessDecision = 'pending' | 'approved' | 'rejected'

export interface AccessRequest {
  uid: string
  email: string
  displayName: string
  photoURL: string
  provider: string
  status: AccessDecision
  requestedAt: string | null
  decidedAt: string | null
  decidedBy: string | null
}

function toIso(value: unknown): string | null {
  return value instanceof Timestamp ? value.toDate().toISOString() : null
}

function fromData(uid: string, data: Record<string, unknown>): AccessRequest {
  const status = data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending'
  return {
    uid,
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? ''),
    photoURL: String(data.photoURL ?? ''),
    provider: String(data.provider ?? ''),
    status,
    requestedAt: toIso(data.requestedAt),
    decidedAt: toIso(data.decidedAt),
    decidedBy: typeof data.decidedBy === 'string' ? data.decidedBy : null,
  }
}

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase()
}

/** True when the signed-in user's email is listed in admins/{email}. */
export async function checkIsAdmin(user: User): Promise<boolean> {
  const db = getDb()
  const email = normalizeEmail(user.email)
  if (!db || !email) return false
  try {
    const snap = await getDoc(doc(db, 'admins', email))
    return snap.exists()
  } catch {
    // Rules refuse the read for anyone who is not this admin: not an admin.
    return false
  }
}

/**
 * Follows the user's own request. `null` means there is no request on the server yet.
 * Results that come only from the offline cache and say "no request" are skipped,
 * so a request is never created twice while the connection is slow.
 */
export function watchOwnRequest(
  uid: string,
  onChange: (request: AccessRequest | null) => void,
  onError: (error: Error) => void,
): () => void {
  const db = getDb()
  if (!db) return () => {}
  return onSnapshot(
    doc(db, 'accessRequests', uid),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.exists()) return onChange(fromData(uid, snap.data()))
      if (!snap.metadata.fromCache) onChange(null)
    },
    onError,
  )
}

/** Creates the "pending" request of the signed-in user and emails the administrator. */
export async function createOwnRequest(user: User): Promise<void> {
  const db = getDb()
  if (!db) return
  await setDoc(doc(db, 'accessRequests', user.uid), {
    uid: user.uid,
    email: user.email ?? '',
    displayName: (user.displayName ?? user.providerData[0]?.displayName ?? '').slice(0, 120),
    photoURL: (user.photoURL ?? user.providerData[0]?.photoURL ?? '').slice(0, 1000),
    provider: user.providerData.map((p) => p.providerId).join(',').slice(0, 100) || 'unknown',
    status: 'pending',
    requestedAt: serverTimestamp(),
  })
  await notifyAdmin(user)
}

/** Asks the server to email the administrator about the new request. A failure here is not fatal. */
async function notifyAdmin(user: User): Promise<void> {
  try {
    const token = await user.getIdToken()
    const response = await fetch('/api/access-request', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) console.warn('Access request email was not sent', response.status)
  } catch (e) {
    console.warn('Access request email was not sent', e)
  }
}

/** All requests, newest first. Administrators only. */
export function watchAllRequests(
  onChange: (requests: AccessRequest[]) => void,
  onError: (error: Error) => void,
): () => void {
  const db = getDb()
  if (!db) return () => {}
  return onSnapshot(
    query(collection(db, 'accessRequests'), orderBy('requestedAt', 'desc')),
    (snap) => onChange(snap.docs.map((d) => fromData(d.id, d.data()))),
    onError,
  )
}

/** Approves or rejects (also: takes access away from) an account. Administrators only. */
export async function decideRequest(uid: string, status: 'approved' | 'rejected', admin: User): Promise<void> {
  const db = getDb()
  if (!db) return
  await updateDoc(doc(db, 'accessRequests', uid), {
    status,
    decidedAt: serverTimestamp(),
    decidedBy: normalizeEmail(admin.email),
  })
}
