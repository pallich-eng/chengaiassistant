import { createEmptyState, createInitialState } from './sample-data'
import type { DemoState, Project } from './types'
import { isDefaultProject } from './projects'

/** Before projects existed, the single vessel's data lived under this key. It now belongs to the demo project. */
const LEGACY_STATE_KEY = 'ai-ops-assistant:demo-state:v1'
const PROJECTS_KEY = 'ai-ops-assistant:projects:v1'
const ACTIVE_PROJECT_KEY = 'ai-ops-assistant:active-project:v1'

const stateKey = (projectId: string) => `ai-ops-assistant:project:${projectId}:state:v1`

export type StorageStatus = 'ok' | 'unavailable' | 'recovered'

export function isValidState(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    v.version === 1 &&
    Array.isArray(v.sources) &&
    Array.isArray(v.events) &&
    Array.isArray(v.issues) &&
    Array.isArray(v.clarifications) &&
    Array.isArray(v.reports) &&
    (v.sources as unknown[]).every((s) => !!s && typeof (s as { id?: unknown }).id === 'string') &&
    (v.issues as unknown[]).every((i) => !!i && typeof (i as { id?: unknown }).id === 'string')
  )
}

export function isValidProject(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.vesselName === 'string' &&
    typeof v.company === 'string' &&
    typeof v.startDate === 'string'
  )
}

function read(key: string): string | null {
  return window.localStorage.getItem(key)
}

function write(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/** Fresh data for a project: the original data for Telford 31, empty for a new vessel. */
export function freshState(project: Pick<Project, 'id'>): DemoState {
  return isDefaultProject(project) ? createInitialState() : createEmptyState()
}

export function loadState(project: Project): { state: DemoState; status: StorageStatus } {
  let raw: string | null
  try {
    raw = read(stateKey(project.id)) ?? (isDefaultProject(project) ? read(LEGACY_STATE_KEY) : null)
  } catch {
    return { state: freshState(project), status: 'unavailable' }
  }
  if (raw === null) {
    const state = freshState(project)
    const ok = saveState(project.id, state)
    return { state, status: ok ? 'ok' : 'unavailable' }
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isValidState(parsed)) return { state: normalizeState(project, parsed), status: 'ok' }
  } catch {
    // fall through to recovery
  }
  const state = freshState(project)
  saveState(project.id, state)
  return { state, status: 'recovered' }
}

/** Demo data saved before projects existed has no reference date; give it the demo's date. */
export function normalizeState(project: Project, state: DemoState): DemoState {
  if (isDefaultProject(project) && !state.referenceDate) return { ...state, referenceDate: createInitialState().referenceDate }
  return state
}

export function saveState(projectId: string, state: DemoState): boolean {
  return write(stateKey(projectId), JSON.stringify(state))
}

export function clearState(projectId: string): void {
  try {
    window.localStorage.removeItem(stateKey(projectId))
  } catch {
    // storage unavailable; nothing to clear
  }
}

export function loadProjects(): Project[] {
  try {
    const parsed: unknown = JSON.parse(read(PROJECTS_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isValidProject) : []
  } catch {
    return []
  }
}

export function saveProjects(projects: Project[]): void {
  write(PROJECTS_KEY, JSON.stringify(projects))
}

export function loadActiveProjectId(): string | null {
  try {
    return read(ACTIVE_PROJECT_KEY)
  } catch {
    return null
  }
}

export function saveActiveProjectId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(ACTIVE_PROJECT_KEY, id)
    else window.localStorage.removeItem(ACTIVE_PROJECT_KEY)
  } catch {
    // ignore
  }
}
