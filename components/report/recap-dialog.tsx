'use client'

import { useMemo } from 'react'
import { Copy, Save } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { ReportView } from '@/components/report/report-view'
import { generateReport } from '@/lib/report'
import { copyReport } from '@/components/report/copy-report'
import { t } from '@/lib/i18n'
import type { PeriodKey } from '@/lib/types'

export function RecapDialog({
  open,
  onOpenChange,
  period,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  period: PeriodKey
}) {
  const { state, saveReport } = useDemoStore()
  const { language } = usePreferences()
  // Regenerate whenever the dialog opens so the generation time reflects that moment.
  const report = useMemo(() => (state && open ? generateReport(state, period) : null), [state, period, open])
  const alreadySaved = Boolean(report && state?.reports.some((r) => r.fingerprint === report.fingerprint))
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b p-5 pr-12">
          <DialogTitle className="text-lg">{t(language, 'Daily Recap')}</DialogTitle>
          <DialogDescription>
            {t(language, 'Deterministic summary of the structured project data for the selected period.')}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-5">{report && <ReportView report={report} />}</div>
        <DialogFooter className="m-0 flex-row flex-wrap justify-end gap-2 rounded-b-xl border-t p-4">
          <Button variant="outline" className="h-10" onClick={() => report && copyReport(report)}>
            <Copy aria-hidden="true" />
            {t(language, 'Copy Report')}
          </Button>
          <Button
            className="h-10"
            disabled={alreadySaved}
            onClick={() => {
              if (!report) return
              const result = saveReport(report)
              if (result === 'duplicate') toast.info(t(language, 'This report is already saved in Report History.'))
              else toast.success(t(language, 'Report saved to Report History.'))
            }}
          >
            <Save aria-hidden="true" />
            {t(language, alreadySaved ? 'Saved to History' : 'Save to History')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
