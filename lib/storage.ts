import { createEmptyState, createInitialState } from './sample-data'
import { getFirebaseAuth } from './firebase'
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

export function scopedLocalKey(key: string): string {
  const uid = getFirebaseAuth()?.currentUser?.uid ?? 'local'
  return `${key}:account:${uid}`
}

export function readScopedLocal(key: string): string | null {
  const scopedKey = scopedLocalKey(key)
  const current = window.localStorage.getItem(scopedKey)
  if (current !== null) return current

  // Move old browser-only data into the first signed-in account's private local namespace.
  const legacy = window.localStorage.getItem(key)
  if (legacy !== null && !scopedKey.endsWith(':account:local')) {
    window.localStorage.setItem(scopedKey, legacy)
    window.localStorage.removeItem(key)
  }
  return legacy
}

export function writeScopedLocal(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(scopedLocalKey(key), value)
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
    raw = readScopedLocal(stateKey(project.id)) ?? (isDefaultProject(project) ? readScopedLocal(LEGACY_STATE_KEY) : null)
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
  return writeScopedLocal(stateKey(projectId), JSON.stringify(state))
}

export function clearState(projectId: string): void {
  try {
    window.localStorage.removeItem(scopedLocalKey(stateKey(projectId)))
  } catch {
    // storage unavailable; nothing to clear
  }
}

export function loadProjects(): Project[] {
  try {
    const parsed: unknown = JSON.parse(readScopedLocal(PROJECTS_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isValidProject) : []
  } catch {
    return []
  }
}

export function saveProjects(projects: Project[]): void {
  writeScopedLocal(PROJECTS_KEY, JSON.stringify(projects))
}

export function loadActiveProjectId(): string | null {
  try {
    return readScopedLocal(ACTIVE_PROJECT_KEY)
  } catch {
    return null
  }
}

export function saveActiveProjectId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(scopedLocalKey(ACTIVE_PROJECT_KEY), id)
    else window.localStorage.removeItem(scopedLocalKey(ACTIVE_PROJECT_KEY))
  } catch {
    // ignore
  }
}
