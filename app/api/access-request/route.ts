import { NextResponse } from 'next/server'
import { decisionLink, emailLinksConfigured } from '@/lib/server/access-links'

/**
 * Emails the administrator when someone asks for access to the site.
 *
 * The browser sends its Firebase ID token. The server reads accessRequests/{uid} from Firestore
 * WITH that token, so Firestore itself checks the token and the rules (only the owner can read it).
 * An email goes out only for a fresh "pending" request.
 *
 * Server-only settings (Vercel → Settings → Environment Variables, not NEXT_PUBLIC):
 *   RESEND_API_KEY      — key from https://resend.com (free plan)
 *   ACCESS_ADMIN_EMAIL  — where to send the notice (the administrator's email)
 *   ACCESS_EMAIL_FROM   — optional sender, default "Chief Engineers Assistant <onboarding@resend.dev>"
 *   FIREBASE_SERVICE_ACCOUNT — optional; adds "Approve" / "Reject" buttons to the email (lib/server/access-links.ts)
 */
export const runtime = 'nodejs'

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
const FRESH_MS = 15 * 60 * 1000 // only requests made in the last 15 minutes
// Accounts already reported by this server instance (stops repeated emails for one request).
const notified = new Set<string>()

function uidFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'))
    const uid = payload.user_id ?? payload.sub
    return typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid) ? uid : null
  } catch {
    return null
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function firestoreBase(): string {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST
  return emulator ? `http://${emulator}/v1` : 'https://firestore.googleapis.com/v1'
}

type FirestoreFields = Record<string, { stringValue?: string; timestampValue?: string }>

export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const uid = token ? uidFromToken(token) : null
  if (!uid || !PROJECT_ID) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  // Firestore checks the token: only the owner of the request can read it.
  const url = `${firestoreBase()}/projects/${PROJECT_ID}/databases/(default)/documents/accessRequests/${uid}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
  if (!res.ok) return NextResponse.json({ error: 'request not found' }, { status: res.status === 404 ? 404 : 403 })
  const fields = ((await res.json()).fields ?? {}) as FirestoreFields
  const status = fields.status?.stringValue
  const requestedAt = Date.parse(fields.requestedAt?.timestampValue ?? '')
  if (status !== 'pending' || !(Date.now() - requestedAt < FRESH_MS)) {
    return NextResponse.json({ sent: false, reason: 'not a new request' })
  }
  if (notified.has(uid)) return NextResponse.json({ sent: false, reason: 'already sent' })

  const apiKey = process.env.RESEND_API_KEY
  const adminEmail = process.env.ACCESS_ADMIN_EMAIL
  if (!apiKey || !adminEmail) return NextResponse.json({ sent: false, reason: 'email not configured' })

  const name = fields.displayName?.stringValue || '—'
  const email = fields.email?.stringValue || '—'
  const provider = (fields.provider?.stringValue || '').replace(/\.com/g, '').replace(/,/g, ', ') || '—'
  const origin = new URL(request.url).origin
  const link = `${origin}/access`
  const buttons = emailLinksConfigured()
    ? `<p>
        <a href="${decisionLink(origin, uid, 'approved')}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;margin-right:8px">Approve</a>
        <a href="${decisionLink(origin, uid, 'rejected')}" style="display:inline-block;background:#b42318;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Reject</a>
      </p>
      <p style="color:#667;font-size:13px">The button opens a page where you confirm with one more tap. Buttons work for 7 days.</p>`
    : ''
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1c2a4a">
      <h2 style="margin:0 0 12px">New access request</h2>
      <p>Someone has asked for access to <b>Chief Engineers Assistant</b>:</p>
      <table style="border-collapse:collapse;margin:8px 0 16px">
        <tr><td style="padding:4px 12px 4px 0;color:#667">Name</td><td><b>${escapeHtml(name)}</b></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#667">Email</td><td>${escapeHtml(email)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#667">Signed in with</td><td>${escapeHtml(provider)}</td></tr>
      </table>
      ${buttons}
      <p><a href="${link}" style="color:#2563eb">Open access requests on the site</a></p>
      <p style="color:#667;font-size:13px">Until you approve, this person cannot see any data.</p>
    </div>`

  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.ACCESS_EMAIL_FROM || 'Chief Engineers Assistant <onboarding@resend.dev>',
      to: [adminEmail],
      subject: `Access request: ${name} (${email})`,
      html,
    }),
  })
  if (!sent.ok) {
    console.error('Resend error', sent.status, await sent.text())
    return NextResponse.json({ sent: false, reason: 'email service error' }, { status: 502 })
  }
  notified.add(uid)
  return NextResponse.json({ sent: true })
}
