import { del } from '@vercel/blob'
import { NextRequest, NextResponse } from 'next/server'
import { assertFirebaseUserApproved, verifyFirebaseIdToken } from '@/lib/server/firebase-token'

export const runtime = 'nodejs'

export async function DELETE(request: NextRequest) {
  try {
    const authorization = request.headers.get('authorization')
    if (!authorization?.startsWith('Bearer ')) throw new Error('Missing authorization')
    const idToken = authorization.slice('Bearer '.length)
    const identity = await verifyFirebaseIdToken(idToken)
    await assertFirebaseUserApproved(idToken, identity)
    const userId = identity.uid
    const body = (await request.json()) as { pathname?: unknown }
    if (typeof body.pathname !== 'string') throw new Error('Invalid file path')

    const parts = body.pathname.split('/')
    if (
      parts.length !== 7 ||
      parts[0] !== 'users' ||
      parts[1] !== userId ||
      parts[2] !== 'workspaces' ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(parts[3]) ||
      parts[4] !== 'uploads' ||
      !parts[5] ||
      !parts[6]
    ) {
      throw new Error('File is outside your account')
    }
    await del(body.pathname, { access: 'private' })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not remove file' }, { status: 401 })
  }
}
