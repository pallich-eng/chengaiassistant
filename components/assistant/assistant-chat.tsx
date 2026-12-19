'use client'

import { useEffect, useRef, useState } from 'react'
import { Bot, Check, Copy, Eraser, Loader2, Send } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/components/auth/auth-provider'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { getActiveFlags, getEffectiveStatus } from '@/lib/issues'
import { t } from '@/lib/i18n'
import {
  ASSISTANT_ERRORS,
  ASSISTANT_LIMITS,
  type AssistantErrorCode,
  type AssistantResponse,
  type ChatMessage,
} from '@/lib/assistant'
import type { DemoState, Project } from '@/lib/types'

const QUICK_PROMPTS = [
  'Summarise the open issues of this project for my daily report.',
  'Write an email to the superintendent about the issues waiting for spare parts.',
  'Diesel generator: high exhaust temperature on one cylinder. Likely causes and checks?',
  'Translate into professional English:',
]

/** A short, plain-text description of the open project for the model. */
function projectContext(project: Project | null, state: DemoState | null): string {
  if (!project || !state) return ''
  const lines = [`Vessel / project: ${project.vesselName}${project.company ? ` (${project.company})` : ''}`]
  if (state.issues.length === 0) {
    lines.push('No issues recorded in this project yet.')
  } else {
    lines.push(`Issues (${state.issues.length}):`)
    for (const issue of state.issues) {
      const parts = [`- ${issue.equipment}: ${issue.title}`, `status ${getEffectiveStatus(state, issue)}`]
      if (issue.owner) parts.push(`owner ${issue.owner}`)
      if (issue.dueDate) parts.push(`due ${issue.dueDate}`)
      const flags = getActiveFlags(state, issue)
      if (flags.length) parts.push(`attention: ${flags.join(', ')}`)
      let line = parts.join('; ')
      if (issue.openQuestions.length) line += `\n  Open questions: ${issue.openQuestions.join(' | ')}`
      lines.push(line)
    }
  }
  return lines.join('\n').slice(0, ASSISTANT_LIMITS.contextLength)
}

function CopyButton({ text }: { text: string }) {
  const { language } = usePreferences()
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="xs"
      className="text-muted-foreground"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {}
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {t(language, copied ? 'Copied' : 'Copy')}
    </Button>
  )
}

export function AssistantChat() {
  const { status, user } = useAuth()
  const { activeProject, state, showProjectList } = useDemoStore()
  const { language } = usePreferences()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState<AssistantErrorCode | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, waiting, error])

  if (status !== 'signed-in' || !user) return null

  const project = showProjectList ? null : activeProject
  const tooLong = input.trim().length > ASSISTANT_LIMITS.messageLength

  async function send(text: string) {
    const content = text.trim()
    if (!content || waiting || !user) return
    if (content.length > ASSISTANT_LIMITS.messageLength) {
      setError('too_long')
      return
    }
    // Keep the last turns only: the server accepts an odd number of messages starting with the person's.
    const conversation = [...messages, { role: 'user' as const, content }]
    const sent = conversation.slice(-ASSISTANT_LIMITS.historyLength)
    if (sent[0]?.role !== 'user') sent.shift()

    setMessages(conversation)
    setInput('')
    setError(null)
    setWaiting(true)
    try {
      const token = await user.getIdToken()
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: sent, context: projectContext(project, state) }),
      })
      const data = (await response.json().catch(() => ({ error: 'broken' }))) as AssistantResponse
      if ('answer' in data) {
        setMessages([...conversation, { role: 'assistant', content: data.answer }])
        setRemaining(data.remaining)
      } else {
        setError(data.error in ASSISTANT_ERRORS ? data.error : 'broken')
        // Give the question back so it can be sent again.
        setMessages(messages)
        setInput(content)
      }
    } catch {
      setError('broken')
      setMessages(messages)
      setInput(content)
    } finally {
      setWaiting(false)
      inputRef.current?.focus()
    }
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-40 h-11 gap-2 rounded-full px-4 shadow-lg sm:right-6 sm:bottom-6"
        aria-label={t(language, 'Open AI assistant')}
      >
        <Bot className="size-5" aria-hidden="true" />
        <span className="hidden sm:inline">{t(language, 'AI assistant')}</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <div className="border-b px-4 py-3 pr-12">
            <SheetTitle className="flex items-center gap-2 text-base font-semibold">
              <Bot className="size-5 text-primary" aria-hidden="true" />
              {t(language, 'AI assistant')}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {project
                ? `${t(language, 'Knows the issues of project')} ${project.vesselName}`
                : t(language, 'Troubleshooting, emails, reports and translation')}
            </SheetDescription>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {t(
                    language,
                    'Ask about machinery faults, ask for an email or a report, or paste a text to translate. Choose an example:',
                  )}
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="rounded-lg border bg-card px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                      onClick={() => {
                        const text = t(language, prompt)
                        if (text.endsWith(':')) {
                          setInput(`${text}\n`)
                          inputRef.current?.focus()
                        } else {
                          void send(text)
                        }
                      }}
                    >
                      {t(language, prompt)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, i) =>
              message.role === 'user' ? (
                <div key={i} className="ml-8 rounded-lg bg-primary px-3 py-2 text-sm whitespace-pre-wrap text-primary-foreground">
                  {message.content}
                </div>
              ) : (
                <div key={i} className="mr-4 rounded-lg border bg-card px-3 py-2">
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  <div className="mt-1 flex justify-end">
                    <CopyButton text={message.content} />
                  </div>
                </div>
              ),
            )}
            {waiting && (
              <div className="mr-4 flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {t(language, 'Thinking…')}
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-status-attention/40 bg-status-attention/10 px-3 py-2 text-sm" role="alert">
                {t(language, ASSISTANT_ERRORS[error])}
              </div>
            )}
          </div>

          <form
            className="space-y-2 border-t px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
          >
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void send(input)
                }
              }}
              placeholder={t(language, 'Your question…')}
              aria-label={t(language, 'Your question…')}
              aria-invalid={tooLong || undefined}
              className="max-h-40 min-h-12 resize-none"
              disabled={waiting}
            />
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className={tooLong ? 'whitespace-nowrap text-destructive' : 'whitespace-nowrap'}>
                {input.trim().length}/{ASSISTANT_LIMITS.messageLength}
                {remaining !== null && ` · ${t(language, 'left today')}: ${remaining}`}
              </span>
              <div className="flex gap-1">
                {messages.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={waiting}
                    onClick={() => {
                      setMessages([])
                      setError(null)
                    }}
                  >
                    <Eraser aria-hidden="true" />
                    <span className="sr-only sm:not-sr-only">{t(language, 'New chat')}</span>
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={waiting || !input.trim() || tooLong}>
                  <Send aria-hidden="true" />
                  {t(language, 'Send')}
                </Button>
              </div>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
