import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { getDb } from './firebase'

/**
 * Personal data of a signed-in user: users/{uid}.
 * Firestore rules let only the owner (request.auth.uid == uid) read or change this document.
 */
export interface UserProfile {
  uid: string
  displayName: string
  email: string
  photoURL: string
  provider: string
  createdAt: string | null
  lastLoginAt: string | null
}

function toIso(value: unknown): string | null {
  return value instanceof Timestamp ? value.toDate().toISOString() : null
}

/** Saves the user's Google profile on sign-in and returns the stored record. */
export async function syncUserProfile(user: User): Promise<UserProfile> {
  const db = getDb()
  const base = {
    uid: user.uid,
    displayName: (user.displayName ?? user.providerData[0]?.displayName ?? '').slice(0, 120),
    email: user.email ?? '',
    photoURL: (user.photoURL ?? user.providerData[0]?.photoURL ?? '').slice(0, 1000),
    // All sign-in methods linked to this account, e.g. "google.com,github.com".
    provider: user.providerData.map((p) => p.providerId).join(',') || 'unknown',
  }
  const fallback: UserProfile = {
    ...base,
    createdAt: user.metadata.creationTime ? new Date(user.metadata.creationTime).toISOString() : null,
    lastLoginAt: user.metadata.lastSignInTime ? new Date(user.metadata.lastSignInTime).toISOString() : null,
  }
  if (!db) return fallback
  const ref = doc(db, 'users', user.uid)
  const existing = await getDoc(ref)
  await setDoc(
    ref,
    {
      ...base,
      lastLoginAt: serverTimestamp(),
      ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true },
  )
  const saved = await getDoc(ref)
  const data = saved.data() ?? {}
  return {
    ...base,
    createdAt: toIso(data.createdAt) ?? fallback.createdAt,
    lastLoginAt: toIso(data.lastLoginAt) ?? fallback.lastLoginAt,
  }
}
