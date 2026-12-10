import type { DemoState, Issue, Source, SourceEvent } from './types'

export const DEMO_REFERENCE_DATE = '2026-04-12'
export const CURRENT_USER = 'Chief Engineer'

export const SAMPLE_SOURCES: Source[] = [
  {
    id: 'S001',
    date: '2026-04-08',
    subject: 'DG3 — coolant leak',
    from: 'Second Engineer',
    body: 'Morning report from the engine room.\n\nA coolant leak was found on Diesel Generator No. 3. The seal requires replacement. The Second Engineer is responsible for the repair.\n\nDG3 remains available on standby while the leak is monitored.',
  },
  {
    id: 'S002',
    date: '2026-04-09',
    subject: 'DG3 — replacement seal ordered',
    from: 'Procurement',
    body: 'Hello,\n\nThe replacement seal for Diesel Generator No. 3 has been ordered. Delivery to the vessel is expected on 12 April.\n\nWe will share the delivery note once it is available.\n\nProcurement',
  },
  {
    id: 'S003',
    date: '2026-04-12T09:00',
    subject: 'DG3 — seal delivery confirmation',
    from: 'Supplier',
    body: 'Dear Sir/Madam,\n\nThe replacement seal for Diesel Generator No. 3 was delivered to the vessel on 12 April.\n\nKind regards,\nSupplier Logistics',
  },
  {
    id: 'S004',
    date: '2026-04-12T11:00',
    subject: 'DG3 — receipt check',
    from: 'Second Engineer',
    body: 'Checked with the store and the gangway watch.\n\nAs of 11:00 on 12 April, the replacement seal for Diesel Generator No. 3 has not arrived on board.\n\nWill check again this afternoon.',
  },
  {
    id: 'S005',
    date: '2026-04-12',
    subject: 'DG3 — alternative seal approval',
    from: 'Procurement',
    to: 'Chief Engineer',
    body: 'Dear Chief Engineer,\n\nThe supplier has proposed an alternative seal for Diesel Generator No. 3 in case the original part is delayed. Specifications are attached to the original email.\n\nPlease confirm whether the proposed alternative seal is acceptable by 13 April.\n\nProcurement',
  },
  {
    id: 'S006',
    date: '2026-04-10',
    subject: 'DG3 — temperature sensor check',
    from: 'Electrical Engineer',
    body: 'Update on the scheduled check.\n\nThe temperature sensor check on Diesel Generator No. 3 is complete. The sensor is operating correctly.\n\nNo further action required on the sensor.',
  },
  {
    id: 'S007',
    date: '2026-04-11',
    subject: 'Compressor No. 1 — vibration',
    from: 'Watchkeeping Engineer',
    body: 'Night watch note.\n\nIncreased vibration was observed on Compressor No. 1. A diagnostic inspection is required.\n\nReadings were logged in the watch book.',
  },
]

export const SAMPLE_EVENTS: SourceEvent[] = [
  {
    id: 'E001',
    issueId: 'ISS-001',
    date: '2026-04-08',
    kind: 'reported',
    summary: 'Coolant leak reported on DG3. Seal replacement required; Second Engineer responsible for the repair.',
    sourceId: 'S001',
    excerpt:
      'A coolant leak was found on Diesel Generator No. 3. The seal requires replacement. The Second Engineer is responsible for the repair.',
  },
  {
    id: 'E002',
    issueId: 'ISS-001',
    date: '2026-04-09',
    kind: 'planned',
    summary: 'Replacement seal ordered. Delivery expected on 12 Apr 2026 (planned, not a confirmation of receipt).',
    sourceId: 'S002',
    excerpt:
      'The replacement seal for Diesel Generator No. 3 has been ordered. Delivery to the vessel is expected on 12 April.',
  },
  {
    id: 'E003',
    issueId: 'ISS-001',
    date: '2026-04-12T09:00',
    kind: 'claimed',
    summary: 'Supplier states the replacement seal was delivered to the vessel.',
    sourceId: 'S003',
    excerpt: 'The replacement seal for Diesel Generator No. 3 was delivered to the vessel on 12 April.',
  },
  {
    id: 'E004',
    issueId: 'ISS-001',
    date: '2026-04-12T11:00',
    kind: 'disputed',
    summary: 'Second Engineer reports the seal had not arrived on board as of 11:00.',
    sourceId: 'S004',
    excerpt:
      'As of 11:00 on 12 April, the replacement seal for Diesel Generator No. 3 has not arrived on board.',
  },
  {
    id: 'E005',
    issueId: 'ISS-002',
    date: '2026-04-12',
    kind: 'request',
    summary: 'Procurement asks the Chief Engineer to confirm whether the alternative seal is acceptable by 13 Apr 2026.',
    sourceId: 'S005',
    excerpt: 'Please confirm whether the proposed alternative seal is acceptable by 13 April.',
  },
  {
    id: 'E006',
    issueId: 'ISS-003',
    date: '2026-04-10',
    kind: 'completed',
    summary: 'Temperature sensor check completed; sensor operating correctly.',
    sourceId: 'S006',
    excerpt:
      'The temperature sensor check on Diesel Generator No. 3 is complete. The sensor is operating correctly.',
  },
  {
    id: 'E007',
    issueId: 'ISS-004',
    date: '2026-04-11',
    kind: 'observed',
    summary: 'Increased vibration observed on Compressor No. 1. Diagnostic inspection required.',
    sourceId: 'S007',
    excerpt:
      'Increased vibration was observed on Compressor No. 1. A diagnostic inspection is required.',
  },
]

export const SAMPLE_ISSUES: Issue[] = [
  {
    id: 'ISS-001',
    equipment: 'Diesel Generator No. 3',
    title: 'Coolant leak — seal replacement',
    sourceStatus: 'Waiting for Spare Parts',
    owner: 'Second Engineer',
    dueDate: null,
    flags: ['Needs Verification'],
    openQuestions: [
      'Has the replacement seal physically arrived on board?',
      'When is the seal replacement scheduled once the part is confirmed on board?',
      'No due date for the repair is stated in the sources.',
    ],
    conflict: {
      topic: 'Delivery of the replacement seal on 12 Apr 2026',
      statements: [
        {
          sourceId: 'S003',
          label: 'Supplier, 12 Apr 2026, 09:00',
          excerpt: 'The replacement seal for Diesel Generator No. 3 was delivered to the vessel on 12 April.',
        },
        {
          sourceId: 'S004',
          label: 'Second Engineer, 12 Apr 2026, 11:00',
          excerpt:
            'As of 11:00 on 12 April, the replacement seal for Diesel Generator No. 3 has not arrived on board.',
        },
      ],
      note: 'Neither statement has been accepted as verified. Receipt on board is not confirmed.',
    },
    reportNotes: [
      {
        text: 'Delivery was expected on 12 Apr 2026. This is a planned delivery, not a confirmation of receipt.',
        sourceIds: ['S002'],
      },
      {
        text: 'Receipt on board is unverified: the supplier states the seal was delivered, while the Second Engineer reports it had not arrived as of 11:00.',
        sourceIds: ['S003', 'S004'],
      },
      {
        text: 'The completed temperature sensor check on DG3 is a separate task and does not close this repair.',
        sourceIds: ['S006'],
      },
    ],
  },
  {
    id: 'ISS-002',
    equipment: 'Diesel Generator No. 3',
    title: 'Approve alternative seal',
    sourceStatus: 'In Progress',
    owner: 'Chief Engineer (you)',
    dueDate: '2026-04-13',
    flags: ['Awaiting My Reply'],
    awaitingReplyNote: 'No reply found in the sample dataset',
    openQuestions: ['Is the proposed alternative seal acceptable?'],
    reportNotes: [
      {
        text: 'Procurement asked you to confirm whether the proposed alternative seal is acceptable by 13 Apr 2026. No reply found in the sample dataset.',
        sourceIds: ['S005'],
      },
    ],
  },
  {
    id: 'ISS-003',
    equipment: 'Diesel Generator No. 3',
    title: 'Temperature sensor check',
    sourceStatus: 'Completed',
    owner: null,
    dueDate: null,
    flags: [],
    openQuestions: [],
    reportNotes: [
      {
        text: 'Check reported complete by the Electrical Engineer; sensor operating correctly.',
        sourceIds: ['S006'],
      },
    ],
  },
  {
    id: 'ISS-004',
    equipment: 'Compressor No. 1',
    title: 'Increased vibration — diagnostic inspection',
    sourceStatus: 'Unknown',
    owner: null,
    dueDate: null,
    flags: [],
    openQuestions: [
      'Who is responsible for the diagnostic inspection?',
      'What is the deadline for the inspection?',
      'Has the inspection been scheduled or started?',
    ],
    reportNotes: [
      {
        text: 'Increased vibration observed; a diagnostic inspection is required. Owner not specified. Due date not specified.',
        sourceIds: ['S007'],
      },
    ],
  },
]

export function createInitialState(): DemoState {
  return {
    version: 1,
    referenceDate: DEMO_REFERENCE_DATE,
    sources: structuredClone(SAMPLE_SOURCES),
    events: structuredClone(SAMPLE_EVENTS),
    issues: structuredClone(SAMPLE_ISSUES),
    clarifications: [],
    reports: [],
  }
}

/** Starting data for a new real project: nothing recorded yet. */
export function createEmptyState(): DemoState {
  return { version: 1, sources: [], events: [], issues: [], clarifications: [], reports: [] }
}
