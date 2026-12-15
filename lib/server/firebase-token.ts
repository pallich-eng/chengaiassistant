import { createPublicKey, verify } from 'node:crypto'

const FIREBASE_CERTS_URL = 'https://www.googleapis.com/service_accounts/v1/metadata/x509/securetoken@system.gserviceaccount.com'
const FIRESTORE_API_URL = 'https://firestore.googleapis.com/v1/projects'
let cachedCerts: Record<string, string> | null = null
let certsExpireAt = 0

async function getFirebaseCerts(forceRefresh = false): Promise<Record<string, string>> {
  if (!forceRefresh && cachedCerts && Date.now() < certsExpireAt) return cachedCerts
  const response = await fetch(FIREBASE_CERTS_URL, { cache: 'no-store' })
  if (!response.ok) throw new Error('Could not load Firebase signing certificates')
  const certs = (await response.json()) as Record<string, string>
  const maxAge = response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]
  cachedCerts = certs
  certsExpireAt = Date.now() + Number(maxAge ?? 3600) * 1000
  return certs
}

function decodeJson<T>(part: string): T {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as T
}

export interface FirebaseIdentity {
  uid: string
  email: string
}

export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseIdentity> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('Firebase project is not configured')
  if (idToken.length > 10_000) throw new Error('Invalid Firebase token')
  const [encodedHeader, encodedPayload, encodedSignature, extra] = idToken.split('.')
  if (!encodedHeader || !encodedPayload || !encodedSignature || extra !== undefined) throw new Error('Invalid Firebase token')

  const header = decodeJson<{ alg?: string; kid?: string }>(encodedHeader)
  const payload = decodeJson<Record<string, unknown>>(encodedPayload)
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid Firebase token header')

  const now = Math.floor(Date.now() / 1000)
  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof payload.exp !== 'number' || payload.exp <= now ||
    typeof payload.iat !== 'number' || payload.iat > now + 300 ||
    typeof payload.sub !== 'string' || !payload.sub
  ) {
    throw new Error('Invalid Firebase token claims')
  }

  let cert = (await getFirebaseCerts())[header.kid]
  if (!cert) cert = (await getFirebaseCerts(true))[header.kid]
  if (!cert) throw new Error('Unknown Firebase signing key')
  const signedData = Buffer.from(`${encodedHeader}.${encodedPayload}`)
  const signature = Buffer.from(encodedSignature, 'base64url')
  if (!verify('RSA-SHA256', signedData, createPublicKey(cert), signature)) {
    throw new Error('Invalid Firebase token signature')
  }

  const firebaseClaims = payload.firebase as { sign_in_provider?: unknown } | undefined
  if (!['google.com', 'github.com'].includes(String(firebaseClaims?.sign_in_provider))) {
    throw new Error('Unsupported sign-in provider')
  }
  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
  }
}

/** Confirm approval with Firestore using the caller's own token and the published security rules. */
export async function assertFirebaseUserApproved(idToken: string, identity: FirebaseIdentity): Promise<void> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('Firebase project is not configured')
  const base = `${FIRESTORE_API_URL}/${projectId}/databases/(default)/documents`
  const headers = { Authorization: `Bearer ${idToken}` }
  const [requestResponse, adminResponse] = await Promise.all([
    fetch(`${base}/accessRequests/${identity.uid}`, { headers, cache: 'no-store' }),
    identity.email
      ? fetch(`${base}/admins/${encodeURIComponent(identity.email)}`, { headers, cache: 'no-store' })
      : Promise.resolve(null),
  ])

  if (adminResponse?.ok) return
  if (requestResponse.ok) {
    const document = (await requestResponse.json()) as {
      fields?: { status?: { stringValue?: unknown } }
    }
    if (document.fields?.status?.stringValue === 'approved') return
  }
  throw new Error('This account is not approved to use the site')
}
