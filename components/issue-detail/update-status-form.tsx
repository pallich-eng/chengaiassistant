'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useDemoStore } from '@/components/demo-store'
import { selectClassName } from '@/components/overview/issue-filters'
import { getEffectiveStatus } from '@/lib/issues'
import { ISSUE_STATUSES, type Issue, type IssueStatus } from '@/lib/types'

const MIN_EXPLANATION = 10

export function UpdateStatusForm({ issue, onDone }: { issue: Issue; onDone: () => void }) {
  const { state, addClarification } = useDemoStore()
  const current = state ? getEffectiveStatus(state, issue) : issue.sourceStatus
  const [status, setStatus] = useState<IssueStatus>(current)
  const [explanation, setExplanation] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = explanation.trim()
    if (status === current) {
      setError(`The status is already “${current}”. Choose a different status.`)
      return
    }
    if (text.length < MIN_EXPLANATION) {
      setError(`An explanation is required (at least ${MIN_EXPLANATION} characters).`)
      return
    }
    addClarification(issue.id, status, text)
    toast.success('User clarification recorded. Original sources were not changed.')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">Update Status</h3>
        <p className="text-sm text-muted-foreground">
          Recorded as a separate user clarification with the current time. Sources and history are preserved.
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-status" className="text-sm font-medium">
          New status
        </label>
        <select
          id="new-status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as IssueStatus)
            setError(null)
          }}
          className={selectClassName}
        >
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
              {s === current ? ' (current)' : ''}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="explanation" className="text-sm font-medium">
          Explanation <span className="text-status-attention">(required)</span>
        </label>
        <Textarea
          id="explanation"
          value={explanation}
          onChange={(e) => {
            setExplanation(e.target.value)
            setError(null)
          }}
          placeholder="e.g. Confirmed with the store keeper that the seal is on board."
          rows={3}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'status-form-error' : undefined}
          className="text-base"
        />
      </div>
      {error && (
        <p id="status-form-error" role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="h-10">
          Save clarification
        </Button>
        <Button type="button" variant="ghost" className="h-10" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
