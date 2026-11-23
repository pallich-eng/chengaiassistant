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

export function ResetDemoDialog() {
  const { resetDemo } = useDemoStore()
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
        Reset Demo Data
      </AlertDialogTrigger>
      <AlertDialogContent className="p-6 sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Resetting removes all saved demo changes, including status clarifications and report history, and
            restores the original sample data. Uploaded TXT files from this session are also cleared. Demo data
            is kept in this browser&apos;s local storage only and is not secure corporate storage.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              resetDemo()
              setOpen(false)
              toast.success('Demo data reset to the original sample data.')
            }}
          >
            Reset Demo Data
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
