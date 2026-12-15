import type { Project } from './types'
import { readScopedLocal, scopedLocalKey, writeScopedLocal } from './storage'

export const DEMO_PHOTO_URL = '/vessel-header-hq.jpg'

/** Firestore documents are limited to 1 MiB, so photos are stored well below that. */
const MAX_DATA_URL_LENGTH = 900_000
const MAX_SIDE = 1600

const photoKey = (projectId: string) => `ai-ops-assistant:project:${projectId}:photo:v1`

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read the image'))
    }
    img.src = url
  })
}

/** Shrinks a photo to at most 1600 px and re-encodes it as JPEG small enough for one Firestore document. */
export async function compressPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-image')
  const img = await loadImage(file)
  let scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.7, 0.6]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl
    }
    scale *= 0.75
  }
  throw new Error('too-large')
}

export function loadLocalPhoto(project: Project): string | null {
  try {
    const raw = readScopedLocal(photoKey(project.id))
    if (!raw) return null
    const { version, dataUrl } = JSON.parse(raw) as { version?: string; dataUrl?: string }
    return version === project.photoUpdatedAt && typeof dataUrl === 'string' ? dataUrl : null
  } catch {
    return null
  }
}

export function saveLocalPhoto(projectId: string, version: string, dataUrl: string): void {
  try {
    writeScopedLocal(photoKey(projectId), JSON.stringify({ version, dataUrl }))
  } catch {
    // Browser storage full: the photo still comes from the cloud.
  }
}

export function removeLocalPhoto(projectId: string): void {
  try {
    window.localStorage.removeItem(scopedLocalKey(photoKey(projectId)))
  } catch {
    // ignore
  }
}
