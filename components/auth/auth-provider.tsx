'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { syncUserProfile, type UserProfile } from '@/lib/user-profile'

/**
 * disabled: Firebase is not configured, the site works without sign-in (browser storage only).
 * loading: checking whether a user is already signed in (saved session).
 */
export type AuthStatus = 'disabled' | 'loading' | 'signed-out' | 'signed-in'

interface AuthValue {
  status: AuthStatus
  user: User | null
  profile: UserProfile | null
  /** True while the Google window is open. */
  signingIn: boolean
  /** English message key of the last sign-in error, translated by the caller. */
  error: string | null
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

function errorMessage(code: string): string | null {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null // the user closed the Google window: not an error
    case 'auth/network-request-failed':
      return 'No connection to Google. Check the internet and try again.'
    case 'auth/unauthorized-domain':
      return 'Sign-in is not allowed on this website address.'
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled for this app yet.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.'
    default:
      return 'Could not sign in with Google. Please try again.'
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isFirebaseConfigured ? 'loading' : 'disabled')
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth()
    if (!auth) return
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    setError(null)
    setSigningIn(true)
    try {
      await signInWithPopup(auth, provider)
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        // Popups blocked (some phones and in-app browsers): open Google in the same tab instead.
        await signInWithRedirect(auth, provider)
        return
      }
      console.error('Google sign-in failed', e)
      setError(errorMessage(code))
    } finally {
      setSigningIn(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth()
    if (!auth) return
    await firebaseSignOut(auth)
  }, [])

  const value = useMemo(
    () => ({ status, user, profile, signingIn, error, signInWithGoogle, signOut }),
    [status, user, profile, signingIn, error, signInWithGoogle, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
