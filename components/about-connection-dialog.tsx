'use client'

import { Info } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'

export function AboutConnectionDialog() {
  const { language } = usePreferences()
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            className="h-9 justify-start gap-2 px-2 text-sm text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          />
        }
      >
        <Info aria-hidden="true" />
        {t(language, 'About connection')}
      </DialogTrigger>
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">{t(language, 'About connection')}</DialogTitle>
          <DialogDescription className="text-base text-foreground">
            {t(language, 'Email integration is planned for a later version. This prototype uses sample data.')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button />}>{t(language, 'Got it')}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
