import { createHmac, timingSafeEqual } from 'node:crypto'
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'

/**
 * One-click "Approve / Reject" links in the administrator's email.
 *
 * FIREBASE_SERVICE_ACCOUNT (Vercel, server-only): the JSON key of the Firebase service account
 * (Firebase console → Project settings → Service accounts → Generate new private key).
 * It lets the server change accessRequests/{uid} without the administrator being signed in,
 * and its private key also signs the links, so a link cannot be forged or changed.
 */
export type EmailDecision = 'approved' | 'rejected'

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000 // links work for 7 days

function serviceAccount(): (ServiceAccount & { privateKey: string }) | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  try {
    const json = JSON.parse(raw)
    if (!json.private_key || !json.client_email) return null
    return {
      projectId: json.project_id,
      clientEmail: json.client_email,
      // Keys pasted into env settings sometimes keep "\n" as two characters.
      privateKey: String(json.private_key).replace(/\\n/g, '\n'),
    }
  } catch {
    return null
  }
}

export function emailLinksConfigured(): boolean {
  return serviceAccount() !== null
}

export function adminDb(): Firestore | null {
  const account = serviceAccount()
  if (!account) return null
  const app = getApps()[0] ?? initializeApp({ credential: cert(account), projectId: account.projectId })
  return getFirestore(app)
}

function signature(uid: string, decision: EmailDecision, exp: number): string {
  const account = serviceAccount()
  if (!account) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set')
  return createHmac('sha256', account.privateKey).update(`access:${uid}:${decision}:${exp}`).digest('base64url')
}

/** Link for the email button. */
export function decisionLink(origin: string, uid: string, decision: EmailDecision): string {
  const exp = Date.now() + LINK_TTL_MS
  const params = new URLSearchParams({ uid, d: decision, exp: String(exp), sig: signature(uid, decision, exp) })
  return `${origin}/api/access-decision?${params}`
}

export type LinkCheck = { ok: true; uid: string; decision: EmailDecision } | { ok: false; reason: 'invalid' | 'expired' }

export function checkLink(params: URLSearchParams): LinkCheck {
  const uid = params.get('uid') ?? ''
  const decision = params.get('d')
  const exp = Number(params.get('exp'))
  const sig = params.get('sig') ?? ''
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid) || (decision !== 'approved' && decision !== 'rejected') || !exp) {
    return { ok: false, reason: 'invalid' }
  }
  const expected = Buffer.from(signature(uid, decision, exp))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: 'invalid' }
  if (Date.now() > exp) return { ok: false, reason: 'expired' }
  return { ok: true, uid, decision }
}
