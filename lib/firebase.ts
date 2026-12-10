import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

/**
 * Firebase settings come from environment variables (see .env.example).
 * NEXT_PUBLIC_* values are inlined into the browser bundle at build time;
 * the Firebase web config is not secret, access is controlled by Firestore security rules.
 */
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

/** Id of the built-in demo project. Its data lives in workspaces/{id}, as it did before projects existed. */
export const WORKSPACE_ID = process.env.NEXT_PUBLIC_FIREBASE_WORKSPACE_ID || 'default-vessel'

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
)

let db: Firestore | null = null

/** Returns the Firestore instance, or null when Firebase is not configured. Browser only. */
export function getDb(): Firestore | null {
  if (!isFirebaseConfigured || typeof window === 'undefined') return null
  if (db) return db
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
  try {
    // Offline cache in IndexedDB: the app keeps working with a slow or lost
    // satellite link and Firestore syncs queued changes when the link returns.
    db = initializeFirestore(app, {
      ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  } catch {
    // Already initialized (e.g. hot reload) or IndexedDB unavailable.
    db = getFirestore(app)
  }
  // Optional local Firestore emulator for development, e.g. "localhost:8080".
  const emulator = process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST
  if (emulator) {
    const [host, port] = emulator.split(':')
    try {
      connectFirestoreEmulator(db, host, Number(port))
    } catch {
      // already connected
    }
  }
  return db
}
