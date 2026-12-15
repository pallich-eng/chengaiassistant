export type IssueStatus =
  | 'In Progress'
  | 'Waiting for Spare Parts'
  | 'On Hold'
  | 'Completed'
  | 'Unknown'

export const ISSUE_STATUSES: IssueStatus[] = [
  'In Progress',
  'Waiting for Spare Parts',
  'On Hold',
  'Completed',
  'Unknown',
]

export type AttentionFlag = 'Awaiting My Reply' | 'Needs Verification'

export const ATTENTION_FLAGS: AttentionFlag[] = ['Awaiting My Reply', 'Needs Verification']

/** An original document, such as an email. Never modified after creation. */
export interface Source {
  id: string
  /** ISO-like local date or datetime, e.g. "2026-04-12" or "2026-04-12T09:00" */
  date: string
  subject: string
  from: string
  to?: string
  body: string
}

export type EventKind =
  | 'reported'
  | 'planned'
  | 'claimed'
  | 'disputed'
  | 'request'
  | 'completed'
  | 'observed'

/** A dated, structured fact derived from exactly one source excerpt. */
export interface SourceEvent {
  id: string
  issueId: string
  date: string
  kind: EventKind
  summary: string
  sourceId: string
  /** Exact substring of the source body. */
  excerpt: string
}

export interface ConflictStatement {
  sourceId: string
  excerpt: string
  label: string
}

export interface IssueConflict {
  topic: string
  statements: ConflictStatement[]
  note: string
}

export interface ReportNote {
  text: string
  sourceIds: string[]
}

export interface Issue {
  id: string
  equipment: string
  title: string
  /** Status derived from sources. User clarifications are stored separately. */
  sourceStatus: IssueStatus
  owner: string | null
  dueDate: string | null
  flags: AttentionFlag[]
  awaitingReplyNote?: string
  openQuestions: string[]
  conflict?: IssueConflict
  reportNotes: ReportNote[]
}

/** A correction entered by the user. Kept apart from source-derived data. */
export interface UserClarification {
  id: string
  issueId: string
  /** Actual ISO timestamp when the user recorded it. */
  recordedAt: string
  previousStatus: IssueStatus
  newStatus: IssueStatus
  explanation: string
}

export type PeriodKey = 'today' | 'last7' | 'all'

export type ReportRef =
  | { kind: 'source'; id: string }
  | { kind: 'clarification'; id: string; label: string }

export interface ReportItem {
  text: string
  refs: ReportRef[]
  details?: ReportItem[]
}

export interface ReportSection {
  title: string
  emptyText: string
  items: ReportItem[]
}

export interface GeneratedReport {
  period: PeriodKey
  periodLabel: string
  rangeLabel: string
  referenceDate: string
  generatedAt: string
  sections: ReportSection[]
  fingerprint: string
}

export interface SavedReport extends GeneratedReport {
  id: string
  savedAt: string
}

export interface DemoState {
  version: 1
  /** Date that "today" means for this data. Set for the demo project; real projects use the current date. */
  referenceDate?: string
  sources: Source[]
  events: SourceEvent[]
  issues: Issue[]
  clarifications: UserClarification[]
  reports: SavedReport[]
}

export interface UploadedFile {
  id: string
  ownerUid?: string
  name: string
  size: number
  uploadedAt: string
  mimeType: string
  text: string
  hash: string
  extractionStatus: 'extracted' | 'preview-only'
  extractionNote?: string
  storagePath?: string
}

/** One vessel / contract. Each project has its own separate data. */
export interface Project {
  id: string
  vesselName: string
  company: string
  /** ISO date, e.g. "2026-12-10" */
  startDate: string
  createdAt: string
  /** The built-in sample project with demo data. */
  isDemo?: boolean
  /** Set when the vessel photo was last changed; absent when the project has no photo. */
  photoUpdatedAt?: string
}
