import { WORKSPACE_ID } from './firebase'
import type { Project } from './types'

/**
 * The first vessel project (Telford 31). It keeps the data the site had before projects existed
 * and is a normal, fully editable project: a saved record with the same id replaces these defaults.
 */
export const DEFAULT_PROJECT: Project = {
  id: WORKSPACE_ID,
  vesselName: 'Telford 31',
  company: '',
  startDate: '2026-04-01',
  createdAt: '2026-04-01T00:00:00.000Z',
}

export function isDefaultProject(project: Pick<Project, 'id'>): boolean {
  return project.id === DEFAULT_PROJECT.id
}

/** Newest start date first. */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => b.startDate.localeCompare(a.startDate) || a.vesselName.localeCompare(b.vesselName))
}

/** Merges project lists from this browser and the cloud, keeping one entry per id (later lists win). */
export function mergeProjects(...lists: Project[][]): Project[] {
  const byId = new Map<string, Project>([[DEFAULT_PROJECT.id, DEFAULT_PROJECT]])
  for (const list of lists)
    for (const p of list) {
      const { isDemo: _old, ...rest } = p
      void _old
      byId.set(p.id, rest)
    }
  return sortProjects([...byId.values()])
}

export function makeProjectId(vesselName: string): string {
  const slug = vesselName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 6)
      : Math.random().toString(16).slice(2, 8)
  return `${slug || 'vessel'}-${random}`
}
