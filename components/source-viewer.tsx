'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useDemoStore } from '@/components/demo-store'
import { formatDemoDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface SourceViewerValue {
  openSource: (sourceId: string, excerpt?: string) => void
}

const SourceViewerContext = createContext<SourceViewerValue | null>(null)

export function SourceViewerProvider({ children }: { children: React.ReactNode }) {
  const { state } = useDemoStore()
  const [target, setTarget] = useState<{ sourceId: string; excerpt?: string } | null>(null)
  const [open, setOpen] = useState(false)

  const openSource = useCallback((sourceId: string, excerpt?: string) => {
    setTarget({ sourceId, excerpt })
    setOpen(true)
  }, [])

  const value = useMemo(() => ({ openSource }), [openSource])
  const source = target ? state?.sources.find((s) => s.id === target.sourceId) : undefined

  return (
    <SourceViewerContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 sm:max-w-2xl">
          {source ? (
            <>
              <DialogHeader>
                <p className="font-mono text-sm font-semibold text-primary">{source.id}</p>
                <DialogTitle className="text-lg leading-snug text-pretty">{source.subject}</DialogTitle>
                <DialogDescription className="sr-only">Original sample source document</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-muted px-4 py-3 text-sm">
                <dt className="text-muted-foreground">Date</dt>
                <dd>{formatDemoDate(source.date)}</dd>
                <dt className="text-muted-foreground">From</dt>
                <dd>{source.from}</dd>
                {source.to && (
                  <>
                    <dt className="text-muted-foreground">To</dt>
                    <dd>{source.to}</dd>
                  </>
                )}
              </dl>
              <HighlightedBody body={source.body} excerpt={target?.excerpt} />
              {target?.excerpt && (
                <p className="text-sm text-muted-foreground">
                  <mark className="rounded-sm bg-highlight px-1 text-foreground">Highlighted</mark> text supports the
                  selected statement.
                </p>
              )}
            </>
          ) : (
            <DialogHeader>
              <DialogTitle>Source not found</DialogTitle>
              <DialogDescription>
                The source {target?.sourceId} is not available in the current demo data.
              </DialogDescription>
            </DialogHeader>
          )}
        </DialogContent>
      </Dialog>
    </SourceViewerContext.Provider>
  )
}

function HighlightedBody({ body, excerpt }: { body: string; excerpt?: string }) {
  const index = excerpt ? body.indexOf(excerpt) : -1
  return (
    <div className="rounded-lg border bg-card p-4 text-base leading-relaxed whitespace-pre-wrap">
      {index === -1 || !excerpt ? (
        body
      ) : (
        <>
          {body.slice(0, index)}
          <mark className="rounded-sm bg-highlight px-0.5 text-foreground">{excerpt}</mark>
          {body.slice(index + excerpt.length)}
        </>
      )}
    </div>
  )
}

export function useSourceViewer() {
  const ctx = useContext(SourceViewerContext)
  if (!ctx) throw new Error('useSourceViewer must be used within SourceViewerProvider')
  return ctx
}

export function SourceLink({
  sourceId,
  excerpt,
  className,
}: {
  sourceId: string
  excerpt?: string
  className?: string
}) {
  const { openSource } = useSourceViewer()
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        openSource(sourceId, excerpt)
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border border-primary/20 bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
      aria-label={`Open source ${sourceId}`}
    >
      <FileText className="size-3" aria-hidden="true" />
      {sourceId}
    </button>
  )
}
