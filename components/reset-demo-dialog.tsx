'use client'

import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

export function ResetDemoDialog() {
  const { resetDemo } = useDemoStore()
  const { language } = usePreferences()
  const [open, setOpen] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            className="h-9 justify-start gap-2 px-2 text-sm text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          />
        }
      >
        <RotateCcw aria-hidden="true" />
        {t(language, 'Reset Demo Data')}
      </AlertDialogTrigger>
      <AlertDialogContent className="p-6 sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t(language, 'Reset demo data?')}</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            {t(
              language,
              'Resetting removes all saved demo changes, including status clarifications and report history, and restores the original sample data. Uploaded TXT files from this session are also cleared. Demo data is kept in this browser’s local storage only and is not secure corporate storage.',
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t(language, 'Cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              resetDemo()
              setOpen(false)
              toast.success(t(language, 'Demo data reset to the original sample data.'))
            }}
          >
            {t(language, 'Reset Demo Data')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
