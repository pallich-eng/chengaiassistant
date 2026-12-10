'use client'

import { useEffect, useState } from 'react'
import { isFirebaseConfigured } from '@/lib/firebase'
import { loadCloudPhoto } from '@/lib/cloud-storage'
import { DEMO_PHOTO_URL, loadLocalPhoto, saveLocalPhoto } from '@/lib/photos'
import { isDefaultProject } from '@/lib/projects'
import type { Project } from '@/lib/types'

/** URL of the project's vessel photo, or null when it has none. Uses the browser copy, then the cloud. */
export function useProjectPhoto(project: Project | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  const id = project?.id
  const version = project?.photoUpdatedAt
  // Telford 31 shows the original vessel photo until a photo of its own is added.
  const builtIn = project ? isDefaultProject(project) : false

  useEffect(() => {
    if (!project) return setUrl(null)
    if (!version) return setUrl(builtIn ? DEMO_PHOTO_URL : null)
    const local = loadLocalPhoto(project)
    if (local) return setUrl(local)
    setUrl(null)
    if (!isFirebaseConfigured) return
    let cancelled = false
    loadCloudPhoto(project.id)
      .then((dataUrl) => {
        if (cancelled || !dataUrl) return
        saveLocalPhoto(project.id, version, dataUrl)
        setUrl(dataUrl)
      })
      .catch((error) => console.error('Could not load vessel photo', error))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, version, builtIn])

  return url
}
