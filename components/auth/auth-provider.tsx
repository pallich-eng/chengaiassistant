'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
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
import { detectInAppBrowser } from '@/lib/in-app-browser'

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

  const signIn = useCallback(async (method: SignInMethod) => {
    const auth = getFirebaseAuth()
    if (!auth) return
    const provider = makeProvider(method)
    setError(null)
    setSigningIn(method)
    if (detectInAppBrowser(navigator.userAgent)) {
      // Messenger browsers (Telegram, Viber…) can't open popups reliably: go to the sign-in page in this tab.
      try {
        await signInWithRedirect(auth, provider)
      } catch (e) {
        console.error(`${method} sign-in failed`, e)
        setError(errorMessage((e as { code?: string }).code ?? '', method))
        setSigningIn(null)
      }
      return
    }
    try {
      const result = await signInWithPopup(auth, provider)
      // Signed in with Google after a GitHub attempt with the same email: attach GitHub to this account.
      if (pendingCredential.current && method === 'google') {
        try {
          await linkWithCredential(result.user, pendingCredential.current)
          await result.user.reload()
          setUser(auth.currentUser)
        } catch (e) {
          console.error('Could not link GitHub to the account', e)
        }
      }
      pendingCredential.current = null
      setPendingLink(null)
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        // Popups blocked (some phones and in-app browsers): open the sign-in page in the same tab instead.
        await signInWithRedirect(auth, provider)
        return
      }
      if (code === 'auth/account-exists-with-different-credential' && method === 'github') {
        // This email already has an account created with Google: sign in with Google once to link them.
        pendingCredential.current = GithubAuthProvider.credentialFromError(e as never)
        setPendingLink('google')
        setError('This email is already used with Google. Sign in with Google once, and GitHub will be linked to it.')
        return
      }
      console.error(`${method} sign-in failed`, e)
      setError(errorMessage(code, method))
    } finally {
      setSigningIn(null)
    }
  }, [])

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
