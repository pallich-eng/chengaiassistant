import { WORKSPACE_ID } from './firebase'
import type { Project } from './types'

/** The built-in sample project. It keeps the data the site had before projects existed. */
export const DEMO_PROJECT: Project = {
  id: WORKSPACE_ID,
  vesselName: 'Demo vessel',
  company: 'Sample data',
  startDate: '2026-04-01',
  createdAt: '2026-04-01T00:00:00.000Z',
  isDemo: true,
}

/** Demo first, then real projects, newest start date first. */
export function sortProjects(projects: Project[]): Project[] {
  const real = projects.filter((p) => !p.isDemo).sort((a, b) => b.startDate.localeCompare(a.startDate))
  return [DEMO_PROJECT, ...real]
}

/** Merges project lists from this browser and the cloud, keeping one entry per id. */
export function mergeProjects(...lists: Project[][]): Project[] {
  const byId = new Map<string, Project>()
  for (const list of lists) for (const p of list) if (!p.isDemo && p.id !== DEMO_PROJECT.id) byId.set(p.id, p)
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

export function projectLabel(project: Project): string {
  return project.isDemo ? project.vesselName : `${project.vesselName} · ${project.company}`
}
