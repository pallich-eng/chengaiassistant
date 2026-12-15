import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage'

/**
 * Firebase settings come from environment variables (see .env.example).
 * NEXT_PUBLIC_* values are inlined into the browser bundle at build time;
 * the Firebase web config is not secret, access is controlled by Firestore security rules.
 */
/** Sites that proxy /__/auth/* to Firebase (next.config.mjs rewrites) and are set up as OAuth redirect URIs. */
const SELF_HOSTED_AUTH_DOMAINS = ['chengaiassistant.vercel.app']

/**
 * On the production site the sign-in helper runs on the site's own domain, so the sign-in state is not
 * lost on phones that partition third-party storage ("missing initial state"). Elsewhere: firebaseapp.com.
 */
function authDomain(): string | undefined {
  if (typeof window !== 'undefined' && SELF_HOSTED_AUTH_DOMAINS.includes(window.location.hostname)) {
    return window.location.host
  }
  return process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
}

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: authDomain(),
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
let auth: Auth | null = null
let storage: FirebaseStorage | null = null

function app(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig)
}

/**
 * Returns Firebase Authentication, or null when Firebase is not configured. Browser only.
 * The signed-in user is kept in IndexedDB (localStorage as a fallback), so the session
 * survives page reloads and browser restarts until the user signs out.
 */
export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured || typeof window === 'undefined') return null
  if (auth) return auth
  try {
    auth = initializeAuth(app(), {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    })
  } catch {
    // Already initialized (e.g. hot reload).
    auth = getAuth(app())
  }
  // Optional local Auth emulator for development, e.g. "localhost:9099".
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST
  if (emulator) {
    try {
      connectAuthEmulator(auth, `http://${emulator}`, { disableWarnings: true })
    } catch {
      // already connected
    }
  }
  return auth
}

/** Returns the Firestore instance, or null when Firebase is not configured. Browser only. */
export function getDb(): Firestore | null {
  if (!isFirebaseConfigured || typeof window === 'undefined') return null
  if (db) return db
  try {
    // Offline cache in IndexedDB: the app keeps working with a slow or lost
    // satellite link and Firestore syncs queued changes when the link returns.
    db = initializeFirestore(app(), {
      ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  } catch {
    // Already initialized (e.g. hot reload) or IndexedDB unavailable.
    db = getFirestore(app())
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

/** Returns Firebase Storage for original uploaded files, or null when no bucket is configured. */
export function getFirebaseStorage(): FirebaseStorage | null {
  if (!isFirebaseConfigured || !firebaseConfig.storageBucket || typeof window === 'undefined') return null
  if (storage) return storage
  storage = getStorage(app())
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST
  if (emulator) {
    const [host, port] = emulator.split(':')
    try {
      connectStorageEmulator(storage, host, Number(port))
    } catch { /* emulator is optional */ }
  }
  return storage
}
