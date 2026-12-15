import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextRequest, NextResponse } from 'next/server'
import { assertFirebaseUserApproved, verifyFirebaseIdToken } from '@/lib/server/firebase-token'

export const runtime = 'nodejs'

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024
const ALLOWED_CONTENT_TYPES = [
  'application/msword',
  'application/octet-stream',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.ms-outlook',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'message/rfc822',
  'text/plain',
]

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HandleUploadBody
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!clientPayload) throw new Error('Missing upload authorization')
        const details = JSON.parse(clientPayload) as { idToken?: unknown; projectId?: unknown }
        if (typeof details.idToken !== 'string' || typeof details.projectId !== 'string') {
          throw new Error('Invalid upload authorization')
        }
        if (!/^[A-Za-z0-9_-]{1,100}$/.test(details.projectId)) throw new Error('Invalid project')

        const identity = await verifyFirebaseIdToken(details.idToken)
        await assertFirebaseUserApproved(details.idToken, identity)
        const userId = identity.uid
        const expectedPrefix = `users/${userId}/workspaces/${details.projectId}/uploads/`
        if (!pathname.startsWith(expectedPrefix) || pathname.split('/').length !== 7) {
          throw new Error('Upload path is outside your account')
        }

        return {
          access: 'private',
          addRandomSuffix: false,
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
        }
      },
    })
    return NextResponse.json(response)
  } catch {
    return NextResponse.json({ error: 'Upload authorization failed' }, { status: 401 })
  }
}
