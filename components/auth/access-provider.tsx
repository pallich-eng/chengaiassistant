'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { User } from 'firebase/auth'
import {
  checkIsAdmin,
  createOwnRequest,
  watchAllRequests,
  watchOwnRequest,
  type AccessRequest,
} from '@/lib/access'

/**
 * checking: reading the user's access from Firestore.
 * admin / approved: the site opens.
 * pending / rejected: the user waits for the administrator, or was refused.
 * error: access could not be checked (e.g. no connection on the first visit).
 */
export type AccessState = 'checking' | 'admin' | 'approved' | 'pending' | 'rejected' | 'error'

interface AccessValue {
  state: AccessState
  isAdmin: boolean
  /** All access requests, for administrators; empty for everyone else. */
  requests: AccessRequest[]
  requestsError: string | null
}

const AccessContext = createContext<AccessValue>({ state: 'approved', isAdmin: false, requests: [], requestsError: null })

export function AccessProvider({ user, children }: { user: User; children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [own, setOwn] = useState<AccessRequest | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const [requests, setRequests] = useState<AccessRequest[]>([])
  const [requestsError, setRequestsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    checkIsAdmin(user).then((admin) => {
      if (!cancelled) setIsAdmin(admin)
    })
    return () => {
      cancelled = true
    }
  }, [user])

  // The user's own request: created on the first visit, then followed live,
  // so the site opens by itself as soon as the administrator approves it.
  useEffect(() => {
    if (isAdmin !== false) return
    let creating = false
    return watchOwnRequest(
      user.uid,
      (request) => {
        setFailed(false)
        setOwn(request)
        if (request === null && !creating) {
          creating = true
          createOwnRequest(user).catch((e) => {
            console.error('Could not create access request', e)
            setFailed(true)
          })
        }
      },
      (e) => {
        console.error('Could not read access request', e)
        setFailed(true)
      },
    )
  }, [user, isAdmin])

  // Administrators see every request (for the sidebar counter and the Access page).
  useEffect(() => {
    if (!isAdmin) return
    return watchAllRequests(
      (list) => {
        setRequests(list)
        setRequestsError(null)
      },
      (e) => {
        console.error('Could not read access requests', e)
        setRequestsError(e.message)
      },
    )
  }, [isAdmin])

  const state: AccessState =
    isAdmin === true
      ? 'admin'
      : failed
        ? 'error'
        : isAdmin === null || own === undefined || own === null
          ? 'checking'
          : own.status

  const value = useMemo(
    () => ({ state, isAdmin: isAdmin === true, requests, requestsError }),
    [state, isAdmin, requests, requestsError],
  )
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>
}

export function useAccess() {
  return useContext(AccessContext)
}
