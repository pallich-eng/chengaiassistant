import { FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

export function DemoBadge({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        inverted
          ? 'border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground'
          : 'border-status-waiting/30 bg-status-waiting-soft text-status-waiting',
        className,
      )}
    >
      <FlaskConical className="size-3.5" aria-hidden="true" />
      Demo · Sample data
    </span>
  )
}
