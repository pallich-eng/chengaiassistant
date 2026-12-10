import { formatDemoDate, formatTimestamp } from './format'
import {
  getActiveFlags,
  getEffectiveStatus,
  getEventsInPeriod,
  getIssueEvents,
  getIssueSourceIds,
  getLatestClarification,
  getPeriodRange,
  getReferenceDate,
  isOpen,
  issueExistsBy,
} from './issues'
import type {
  DemoState,
  GeneratedReport,
  Issue,
  PeriodKey,
  ReportItem,
  ReportRef,
  ReportSection,
  UserClarification,
} from './types'

export const REPORT_DISCLAIMER =
  'Demo report generated from structured sample data. No AI analysis was performed.'

const sourceRef = (id: string): ReportRef => ({ kind: 'source', id })

function clarificationRef(c: UserClarification): ReportRef {
  return { kind: 'clarification', id: c.id, label: `User clarification · ${formatTimestamp(c.recordedAt)}` }
}

function issueLabel(issue: Issue) {
  return `${issue.equipment} — ${issue.title}`
}

function buildChanges(state: DemoState, period: PeriodKey): ReportItem[] {
  const range = getPeriodRange(period, getReferenceDate(state))
  const issuesById = new Map(state.issues.map((i) => [i.id, i]))
  const eventItems: ReportItem[] = getEventsInPeriod(state, range).map((event) => {
    const issue = issuesById.get(event.issueId)
    return {
      text: `${formatDemoDate(event.date)} · ${issue ? issue.equipment : 'Unknown equipment'}: ${event.summary}`,
      refs: [sourceRef(event.sourceId)],
    }
  })

  const clarificationItems: ReportItem[] = [...state.clarifications]
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
    .map((c) => {
      const issue = issuesById.get(c.issueId)
      return {
        text: `User clarification recorded ${formatTimestamp(c.recordedAt)} · ${
          issue ? issueLabel(issue) : 'Unknown issue'
        }: status changed from ${c.previousStatus} to ${c.newStatus}. Explanation: “${c.explanation}”`,
        refs: [clarificationRef(c)],
      }
    })

  return [...eventItems, ...clarificationItems]
}

function buildStillOpen(state: DemoState, period: PeriodKey): ReportItem[] {
  const range = getPeriodRange(period, getReferenceDate(state))
  return state.issues
    .filter((issue) => issueExistsBy(state, issue, range.end))
    .filter((issue) => isOpen(getEffectiveStatus(state, issue)))
    .map((issue) => {
      const status = getEffectiveStatus(state, issue)
      const clarification = getLatestClarification(state, issue.id)
      const refs: ReportRef[] = getIssueSourceIds(state, issue.id).map(sourceRef)
      if (clarification) refs.push(clarificationRef(clarification))
      const statusText = clarification
        ? `${status} (set by user clarification; source-derived status: ${issue.sourceStatus})`
        : status
      return {
        text: `${issueLabel(issue)}: ${statusText}. Owner: ${issue.owner ?? 'Not specified'}. Due: ${
          issue.dueDate ? formatDemoDate(issue.dueDate) : 'Not specified'
        }.`,
        refs,
        details: issue.reportNotes.map((note) => ({ text: note.text, refs: note.sourceIds.map(sourceRef) })),
      }
    })
}

function buildAwaitingReply(state: DemoState, period: PeriodKey): ReportItem[] {
  const range = getPeriodRange(period, getReferenceDate(state))
  return state.issues
    .filter((issue) => issueExistsBy(state, issue, range.end))
    .filter((issue) => getActiveFlags(state, issue).includes('Awaiting My Reply'))
    .map((issue) => {
      const requests = getIssueEvents(state, issue.id).filter((e) => e.kind === 'request')
      const clarification = getLatestClarification(state, issue.id)
      const refs: ReportRef[] = requests.map((e) => sourceRef(e.sourceId))
      if (clarification) refs.push(clarificationRef(clarification))
      const requestText = requests.map((e) => e.summary).join(' ')
      const parts = [
        `${issueLabel(issue)}: ${requestText}`,
        `Due: ${issue.dueDate ? formatDemoDate(issue.dueDate) : 'Not specified'}.`,
      ]
      if (issue.awaitingReplyNote) parts.push(`${issue.awaitingReplyNote}.`)
      return { text: parts.join(' '), refs }
    })
}

function buildNeedsVerification(state: DemoState, period: PeriodKey): ReportItem[] {
  const range = getPeriodRange(period, getReferenceDate(state))
  return state.issues
    .filter((issue) => issueExistsBy(state, issue, range.end))
    .filter((issue) => getActiveFlags(state, issue).includes('Needs Verification'))
    .map((issue) => {
      const clarification = getLatestClarification(state, issue.id)
      const details: ReportItem[] = (issue.conflict?.statements ?? []).map((s) => ({
        text: `${s.label}: “${s.excerpt}”`,
        refs: [sourceRef(s.sourceId)],
      }))
      if (clarification) {
        details.push({
          text: `Status since set to ${clarification.newStatus} by user clarification. The conflicting source statements remain unverified.`,
          refs: [clarificationRef(clarification)],
        })
      }
      return {
        text: `${issueLabel(issue)}: ${issue.conflict?.topic ?? 'Source statements disagree'}. ${
          issue.conflict?.note ?? ''
        }`.trim(),
        refs: (issue.conflict?.statements ?? []).map((s) => sourceRef(s.sourceId)),
        details,
      }
    })
}

function hashString(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i++) hash = ((hash << 5) + hash + input.charCodeAt(i)) | 0
  return (hash >>> 0).toString(16)
}

export function generateReport(state: DemoState, period: PeriodKey): GeneratedReport {
  const range = getPeriodRange(period, getReferenceDate(state))
  const sections: ReportSection[] = [
    {
      title: 'Changes During This Period',
      emptyText: 'No source events dated within this period.',
      items: buildChanges(state, period),
    },
    { title: 'Still Open', emptyText: 'No open issues as of the end of this period.', items: buildStillOpen(state, period) },
    {
      title: 'Awaiting My Reply',
      emptyText: 'No requests awaiting your reply.',
      items: buildAwaitingReply(state, period),
    },
    {
      title: 'Needs Verification',
      emptyText: 'No conflicting or unverified statements.',
      items: buildNeedsVerification(state, period),
    },
  ]
  return {
    period,
    periodLabel: range.label,
    rangeLabel: range.rangeLabel,
    referenceDate: getReferenceDate(state),
    generatedAt: new Date().toISOString(),
    sections,
    fingerprint: hashString(JSON.stringify({ period, sections })),
  }
}

function refsToText(refs: ReportRef[]): string {
  if (!refs.length) return ''
  return ' ' + refs.map((r) => (r.kind === 'source' ? `[${r.id}]` : `[${r.label}]`)).join(' ')
}

export function reportToText(report: GeneratedReport): string {
  const lines: string[] = [
    'Daily Recap — AI Operations Assistant',
    `Period: ${report.periodLabel} (${report.rangeLabel})`,
    `Data as of ${formatDemoDate(report.referenceDate)}`,
    `Generated: ${formatTimestamp(report.generatedAt)}`,
    REPORT_DISCLAIMER,
    '',
  ]
  for (const section of report.sections) {
    lines.push(section.title.toUpperCase())
    if (!section.items.length) lines.push(`- ${section.emptyText}`)
    for (const item of section.items) {
      lines.push(`- ${item.text}${refsToText(item.refs)}`)
      for (const detail of item.details ?? []) lines.push(`  • ${detail.text}${refsToText(detail.refs)}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}
