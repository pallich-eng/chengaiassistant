import { createInitialState } from './sample-data'
import type { DemoState } from './types'

const STORAGE_KEY = 'ai-ops-assistant:demo-state:v1'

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

export function loadState(): { state: DemoState; status: StorageStatus } {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return { state: createInitialState(), status: 'unavailable' }
  }
  if (raw === null) {
    const state = createInitialState()
    const ok = saveState(state)
    return { state, status: ok ? 'ok' : 'unavailable' }
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isValidState(parsed)) return { state: parsed, status: 'ok' }
  } catch {
    // fall through to recovery
  }
  const state = createInitialState()
  saveState(state)
  return { state, status: 'recovered' }
}

export function saveState(state: DemoState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // storage unavailable; nothing to clear
  }
}
