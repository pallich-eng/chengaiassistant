import { datePart, formatDemoDate } from './format'
import type {
  AttentionFlag,
  DemoState,
  Issue,
  IssueStatus,
  PeriodKey,
  SourceEvent,
  UserClarification,
} from './types'

export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'all', label: 'All Dates' },
]

export interface PeriodRange {
  start: string | null
  end: string
  label: string
  rangeLabel: string
}

function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}

/** "Today" for this data: the demo's fixed date, or the real current date for a real project. */
export function getReferenceDate(state: DemoState): string {
  if (state.referenceDate) return state.referenceDate
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${mm}-${dd}`
}

export function getPeriodRange(period: PeriodKey, end: string): PeriodRange {
  if (period === 'today') {
    return { start: end, end, label: 'Today', rangeLabel: formatDemoDate(end) }
  }
  if (period === 'last7') {
    const start = shiftDate(end, -6)
    return {
      start,
      end,
      label: 'Last 7 Days',
      rangeLabel: `${formatDemoDate(start)} – ${formatDemoDate(end)}`,
    }
  }
  return { start: null, end, label: 'All Dates', rangeLabel: `All dates up to ${formatDemoDate(end)}` }
}

export function isInPeriod(date: string, range: PeriodRange): boolean {
  const d = datePart(date)
  return (range.start === null || d >= range.start) && d <= range.end
}

export function getClarifications(state: DemoState, issueId: string): UserClarification[] {
  return state.clarifications
    .filter((c) => c.issueId === issueId)
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
}

export function getLatestClarification(state: DemoState, issueId: string): UserClarification | undefined {
  const list = getClarifications(state, issueId)
  return list[list.length - 1]
}

export function getEffectiveStatus(state: DemoState, issue: Issue): IssueStatus {
  return getLatestClarification(state, issue.id)?.newStatus ?? issue.sourceStatus
}

/** Awaiting-reply is only active while the request remains open. */
export function getActiveFlags(state: DemoState, issue: Issue): AttentionFlag[] {
  const status = getEffectiveStatus(state, issue)
  return issue.flags.filter((f) => !(f === 'Awaiting My Reply' && status === 'Completed'))
}

export function getIssueEvents(state: DemoState, issueId: string): SourceEvent[] {
  return state.events.filter((e) => e.issueId === issueId).sort((a, b) => a.date.localeCompare(b.date))
}

export function getIssueSourceIds(state: DemoState, issueId: string): string[] {
  return Array.from(new Set(getIssueEvents(state, issueId).map((e) => e.sourceId)))
}

export type LatestUpdate =
  | { kind: 'event'; date: string; summary: string; sourceId: string }
  | { kind: 'clarification'; recordedAt: string; summary: string }

export function getLatestUpdate(state: DemoState, issue: Issue): LatestUpdate | null {
  const clarification = getLatestClarification(state, issue.id)
  if (clarification) {
    return {
      kind: 'clarification',
      recordedAt: clarification.recordedAt,
      summary: `Status set to ${clarification.newStatus}`,
    }
  }
  const events = getIssueEvents(state, issue.id)
  const last = events[events.length - 1]
  return last ? { kind: 'event', date: last.date, summary: last.summary, sourceId: last.sourceId } : null
}

export function issueExistsBy(state: DemoState, issue: Issue, end: string): boolean {
  const events = getIssueEvents(state, issue.id)
  return events.length > 0 && datePart(events[0].date) <= end
}

export function isOpen(status: IssueStatus): boolean {
  return status !== 'Completed'
}

export interface SummaryCounts {
  open: number
  waitingForParts: number
  awaitingReply: number
  conflicts: number
}

export function getSummaryCounts(state: DemoState, range: PeriodRange): SummaryCounts {
  const issues = state.issues.filter((i) => issueExistsBy(state, i, range.end))
  return {
    open: issues.filter((i) => isOpen(getEffectiveStatus(state, i))).length,
    waitingForParts: issues.filter((i) => getEffectiveStatus(state, i) === 'Waiting for Spare Parts').length,
    awaitingReply: issues.filter((i) => getActiveFlags(state, i).includes('Awaiting My Reply')).length,
    conflicts: issues.filter((i) => Boolean(i.conflict)).length,
  }
}

export function getEventsInPeriod(state: DemoState, range: PeriodRange): SourceEvent[] {
  return state.events.filter((e) => isInPeriod(e.date, range)).sort((a, b) => a.date.localeCompare(b.date))
}
