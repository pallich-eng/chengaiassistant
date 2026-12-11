'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  GithubAuthProvider,
  GoogleAuthProvider,
  getRedirectResult,
  linkWithCredential,
  OAuthCredential,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type AuthCredential,
  type AuthProvider as FirebaseAuthProvider,
  type User,
} from 'firebase/auth'
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { syncUserProfile, type UserProfile } from '@/lib/user-profile'
import { prefersRedirect } from '@/lib/in-app-browser'

/**
 * disabled: Firebase is not configured, the site works without sign-in (browser storage only).
 * loading: checking whether a user is already signed in (saved session).
 */
export type AuthStatus = 'disabled' | 'loading' | 'signed-out' | 'signed-in'

export type SignInMethod = 'google' | 'github'

interface AuthValue {
  status: AuthStatus
  user: User | null
  profile: UserProfile | null
  /** The sign-in method whose window is open, or null. */
  signingIn: SignInMethod | null
  /** English message key of the last sign-in error, translated by the caller. */
  error: string | null
  /**
   * Set when GitHub sign-in found an account with the same email that was created with Google:
   * signing in with Google next links GitHub to that account.
   */
  pendingLink: SignInMethod | null
  signIn: (method: SignInMethod) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

// A GitHub credential waiting to be linked survives the page reload of a redirect sign-in.
const PENDING_KEY = 'auth:pending-github-credential'
// Which button started the redirect sign-in, to word an error after the page comes back.
const METHOD_KEY = 'auth:redirect-method'

function savePendingCredential(credential: OAuthCredential | null) {
  if (!credential) return
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(credential.toJSON()))
  } catch {}
}

function loadPendingCredential(): AuthCredential | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    return raw ? OAuthCredential.fromJSON(raw) : null
  } catch {
    return null
  }
}

function clearPendingCredential() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {}
}

function makeProvider(method: SignInMethod): FirebaseAuthProvider {
  if (method === 'github') {
    const provider = new GithubAuthProvider()
    provider.addScope('read:user')
    provider.addScope('user:email')
    return provider
  }
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return provider
}

function errorMessage(code: string, method: SignInMethod): string | null {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null // the user closed the sign-in window: not an error
    case 'auth/network-request-failed':
      return 'No connection. Check the internet and try again.'
    case 'auth/unauthorized-domain':
      return 'Sign-in is not allowed on this website address.'
    case 'auth/operation-not-allowed':
      return method === 'github'
        ? 'GitHub sign-in is not enabled for this app yet.'
        : 'Google sign-in is not enabled for this app yet.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.'
    default:
      return method === 'github'
        ? 'Could not sign in with GitHub. Please try again.'
        : 'Could not sign in with Google. Please try again.'
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isFirebaseConfigured ? 'loading' : 'disabled')
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [signingIn, setSigningIn] = useState<SignInMethod | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingLink, setPendingLink] = useState<SignInMethod | null>(null)
  // GitHub credential waiting to be linked to the Google account with the same email.
  const pendingCredential = useRef<AuthCredential | null>(null)

  useEffect(() => {
    const auth = getFirebaseAuth()
    if (!auth) return
    // Fires once with the saved session (or null), then on every sign-in and sign-out.
    return onAuthStateChanged(auth, (next) => {
      setUser(next)
      setStatus(next ? 'signed-in' : 'signed-out')
      if (!next) return setProfile(null)
      syncUserProfile(next)
        .then(setProfile)
        .catch((e) => console.error('Could not save user profile', e))
    })
  }, [])

  // Links the waiting GitHub credential to the account that just signed in with Google.
  const linkPending = useCallback(async (signedIn: User) => {
    const credential = pendingCredential.current ?? loadPendingCredential()
    pendingCredential.current = null
    clearPendingCredential()
    setPendingLink(null)
    if (!credential) return
    try {
      await linkWithCredential(signedIn, credential)
      await signedIn.reload()
      setUser(getFirebaseAuth()?.currentUser ?? signedIn)
    } catch (e) {
      console.error('Could not link GitHub to the account', e)
    }
  }, [])

  // Shared error handling for popup and redirect sign-in.
  const handleSignInError = useCallback((e: unknown, method: SignInMethod) => {
    const code = (e as { code?: string }).code ?? ''
    if (code === 'auth/account-exists-with-different-credential' && method === 'github') {
      // This email already has an account created with Google: sign in with Google once to link them.
      const credential = GithubAuthProvider.credentialFromError(e as never)
      pendingCredential.current = credential
      savePendingCredential(credential)
      setPendingLink('google')
      setError('This email is already used with Google. Sign in with Google once, and GitHub will be linked to it.')
      return
    }
    console.error(`${method} sign-in failed`, e)
    setError(errorMessage(code, method))
  }, [])

  // Result of a sign-in that went through a full-page redirect (phones and in-app browsers).
  useEffect(() => {
    const auth = getFirebaseAuth()
    if (!auth) return
    getRedirectResult(auth)
      .then((result) => {
        if (!result) return
        if (result.providerId === GoogleAuthProvider.PROVIDER_ID) return linkPending(result.user)
        clearPendingCredential()
      })
      .catch((e) => {
        let method: SignInMethod = 'google'
        try {
          if (sessionStorage.getItem(METHOD_KEY) === 'github') method = 'github'
        } catch {}
        handleSignInError(e, method)
      })
  }, [linkPending, handleSignInError])

  const signIn = useCallback(async (method: SignInMethod) => {
    const auth = getFirebaseAuth()
    if (!auth) return
    const provider = makeProvider(method)
    setError(null)
    setSigningIn(method)
    if (prefersRedirect(navigator.userAgent, navigator.maxTouchPoints)) {
      // Phones and messenger browsers: a popup opens as a new tab, sometimes in another browser
      // (e.g. Telegram → Firefox), which loses the sign-in state ("missing initial state").
      // Going to the sign-in page in this same tab keeps everything together.
      try {
        sessionStorage.setItem(METHOD_KEY, method)
      } catch {}
      try {
        await signInWithRedirect(auth, provider)
      } catch (e) {
        handleSignInError(e, method)
        setSigningIn(null)
      }
      return
    }
    try {
      const result = await signInWithPopup(auth, provider)
      // Signed in with Google after a GitHub attempt with the same email: attach GitHub to this account.
      if (method === 'google') await linkPending(result.user)
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        // Popups blocked: open the sign-in page in the same tab instead.
        try {
          sessionStorage.setItem(METHOD_KEY, method)
        } catch {}
        await signInWithRedirect(auth, provider)
        return
      }
      handleSignInError(e, method)
    } finally {
      setSigningIn(null)
    }
  }, [linkPending, handleSignInError])

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth()
    if (!auth) return
    await firebaseSignOut(auth)
  }, [])

  const value = useMemo(
    () => ({ status, user, profile, signingIn, error, pendingLink, signIn, signOut }),
    [status, user, profile, signingIn, error, pendingLink, signIn, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
