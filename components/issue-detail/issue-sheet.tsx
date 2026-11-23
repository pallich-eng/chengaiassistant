'use client'

import { useState } from 'react'
import { AlertTriangle, HelpCircle, Pencil } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { SourceLink } from '@/components/source-viewer'
import { FlagBadge, StatusBadge } from '@/components/status-badge'
import { IssueTimeline } from '@/components/issue-detail/issue-timeline'
import { ClarificationList } from '@/components/issue-detail/clarification-list'
import { UpdateStatusForm } from '@/components/issue-detail/update-status-form'
import { formatDemoDate } from '@/lib/format'
import { getActiveFlags, getClarifications, getEffectiveStatus, getIssueEvents } from '@/lib/issues'

export function IssueSheet({ issueId, onClose }: { issueId: string | null; onClose: () => void }) {
  const { state } = useDemoStore()
  const [editing, setEditing] = useState(false)
  const issue = issueId && state ? state.issues.find((i) => i.id === issueId) : undefined

  return (
    <Sheet
      open={Boolean(issue)}
      onOpenChange={(open) => {
        if (!open) {
          setEditing(false)
          onClose()
        }
      }}
    >
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
        {issue && state && (
          <>
            <SheetHeader className="gap-2 border-b p-5 pr-12">
              <p className="text-sm text-muted-foreground">{issue.equipment}</p>
              <SheetTitle className="text-xl leading-snug text-pretty">{issue.title}</SheetTitle>
              <SheetDescription className="sr-only">Issue details, timeline, and sources</SheetDescription>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={getEffectiveStatus(state, issue)} />
                {getActiveFlags(state, issue).map((f) => (
                  <FlagBadge key={f} flag={f} />
                ))}
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-6 p-5">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-muted px-4 py-3 text-base">
                <dt className="text-muted-foreground">Owner</dt>
                <dd>{issue.owner ?? <span className="italic text-muted-foreground">Not specified</span>}</dd>
                <dt className="text-muted-foreground">Due date</dt>
                <dd>
                  {issue.dueDate ? (
                    formatDemoDate(issue.dueDate)
                  ) : (
                    <span className="italic text-muted-foreground">Not specified</span>
                  )}
                </dd>
                <dt className="text-muted-foreground">Source status</dt>
                <dd>{issue.sourceStatus}</dd>
                {issue.awaitingReplyNote && (
                  <>
                    <dt className="text-muted-foreground">Reply</dt>
                    <dd>{issue.awaitingReplyNote}</dd>
                  </>
                )}
              </dl>

              {editing ? (
                <UpdateStatusForm issue={issue} onDone={() => setEditing(false)} />
              ) : (
                <Button variant="outline" className="h-10 self-start" onClick={() => setEditing(true)}>
                  <Pencil aria-hidden="true" />
                  Update Status
                </Button>
              )}

              {issue.conflict && (
                <section
                  aria-labelledby="conflict-heading"
                  className="flex flex-col gap-3 rounded-lg border border-status-attention/30 bg-status-attention-soft p-4"
                >
                  <h3 id="conflict-heading" className="flex items-center gap-2 font-semibold text-status-attention">
                    <AlertTriangle className="size-4" aria-hidden="true" />
                    Conflicting evidence
                  </h3>
                  <p className="text-sm">{issue.conflict.topic}</p>
                  <ul className="flex flex-col gap-2">
                    {issue.conflict.statements.map((s) => (
                      <li key={s.sourceId} className="flex flex-col gap-1.5 rounded-md border bg-card p-3">
                        <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                          {s.label}
                          <SourceLink sourceId={s.sourceId} excerpt={s.excerpt} />
                        </span>
                        <blockquote className="border-l-2 border-status-attention/40 pl-3 text-base">
                          &ldquo;{s.excerpt}&rdquo;
                        </blockquote>
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm font-medium">{issue.conflict.note}</p>
                </section>
              )}

              <section aria-labelledby="timeline-heading" className="flex flex-col gap-3">
                <h3 id="timeline-heading" className="font-semibold">
                  Source timeline
                </h3>
                <IssueTimeline events={getIssueEvents(state, issue.id)} />
              </section>

              <section aria-labelledby="clarifications-heading" className="flex flex-col gap-3">
                <h3 id="clarifications-heading" className="font-semibold">
                  User clarifications
                </h3>
                <ClarificationList clarifications={getClarifications(state, issue.id)} />
              </section>

              <section aria-labelledby="questions-heading" className="flex flex-col gap-3">
                <h3 id="questions-heading" className="font-semibold">
                  Open questions
                </h3>
                {issue.openQuestions.length ? (
                  <ul className="flex flex-col gap-2">
                    {issue.openQuestions.map((q) => (
                      <li key={q} className="flex items-start gap-2 text-base">
                        <HelpCircle className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        {q}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">No open questions.</p>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
