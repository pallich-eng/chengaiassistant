import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, checkLink, emailLinksConfigured, type EmailDecision } from '@/lib/server/access-links'

/**
 * "Approve" / "Reject" buttons in the administrator's email.
 * GET shows a confirmation page (so mail scanners that open links change nothing);
 * the button on that page sends POST, which saves the decision in Firestore.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function page(title: string, body: string, status = 200): Response {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${escapeHtml(title)} — Chief Engineers Assistant</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1220;
       font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#e6ebf5;padding:16px;box-sizing:border-box}
  .card{max-width:420px;width:100%;background:#131c2e;border:1px solid #26324a;border-radius:16px;padding:28px;text-align:center}
  h1{font-size:22px;margin:0 0 12px} p{color:#a8b3c7;line-height:1.5;margin:8px 0}
  .who{background:#0f1726;border:1px solid #26324a;border-radius:12px;padding:12px;margin:16px 0;color:#e6ebf5}
  button,a.btn{display:block;width:100%;box-sizing:border-box;border:0;border-radius:10px;padding:14px;font-size:16px;
       font-weight:600;cursor:pointer;margin-top:10px;text-decoration:none}
  .approve{background:#3b82f6;color:#fff} .reject{background:#b42318;color:#fff} .plain{background:#26324a;color:#e6ebf5}
</style></head><body><div class="card">${body}</div></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

const WORDS: Record<EmailDecision, { verb: string; done: string; cls: string }> = {
  approved: { verb: 'Approve', done: 'Access granted', cls: 'approve' },
  rejected: { verb: 'Reject', done: 'Request rejected', cls: 'reject' },
}

function sitePage(origin: string) {
  return `<a class="btn plain" href="${origin}/access">Open access requests</a>`
}

async function load(params: URLSearchParams) {
  if (!emailLinksConfigured()) return { error: page('Not set up', '<h1>Not set up</h1><p>Email buttons are not configured on the server.</p>', 503) }
  const link = checkLink(params)
  if (!link.ok) {
    return {
      error:
        link.reason === 'expired'
          ? page('Link expired', '<h1>Link expired</h1><p>This button is older than 7 days. Decide on the site instead.</p>', 410)
          : page('Invalid link', '<h1>Invalid link</h1><p>This link is damaged or was changed.</p>', 400),
    }
  }
  const db = adminDb()!
  const ref = db.collection('accessRequests').doc(link.uid)
  const snap = await ref.get()
  if (!snap.exists) return { error: page('Not found', '<h1>Request not found</h1>', 404) }
  const data = snap.data() ?? {}
  const who = `<div class="who"><b>${escapeHtml(String(data.displayName || '—'))}</b><br>${escapeHtml(String(data.email || '—'))}</div>`
  return { link, ref, data, who }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const loaded = await load(url.searchParams)
  if ('error' in loaded) return loaded.error
  const { link, data, who } = loaded
  const words = WORDS[link.decision]
  if (data.status === link.decision) {
    return page(words.done, `<h1>Already done</h1>${who}<p>${words.done} earlier.</p>${sitePage(url.origin)}`)
  }
  const hidden = ['uid', 'd', 'exp', 'sig']
    .map((k) => `<input type="hidden" name="${k}" value="${escapeHtml(url.searchParams.get(k) ?? '')}">`)
    .join('')
  return page(
    words.verb,
    `<h1>${words.verb} access?</h1>${who}
     <form method="post" action="/api/access-decision">${hidden}
       <button class="${words.cls}" type="submit">${words.verb}</button>
     </form>${sitePage(url.origin)}`,
  )
}

export async function POST(request: Request) {
  const url = new URL(request.url)
  const form = await request.formData()
  const params = new URLSearchParams()
  for (const k of ['uid', 'd', 'exp', 'sig']) params.set(k, String(form.get(k) ?? ''))
  const loaded = await load(params)
  if ('error' in loaded) return loaded.error
  const { link, ref, who } = loaded
  await ref.update({
    status: link.decision,
    decidedAt: FieldValue.serverTimestamp(),
    decidedBy: (process.env.ACCESS_ADMIN_EMAIL ?? 'email').trim().toLowerCase(),
  })
  const words = WORDS[link.decision]
  const note =
    link.decision === 'approved'
      ? '<p>The site will open for this person by itself.</p>'
      : '<p>This person cannot use the site. You can change it later on the site.</p>'
  return page(words.done, `<h1>${words.done} ✓</h1>${who}${note}${sitePage(url.origin)}`)
}
