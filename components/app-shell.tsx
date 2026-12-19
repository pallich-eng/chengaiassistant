'use client'

import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { SidebarContent } from '@/components/sidebar-content'
import { StorageNotice } from '@/components/storage-notice'
import { MarketTicker } from '@/components/markets/market-ticker'
import { ProjectStart } from '@/components/projects/project-start'
import { useDemoStore } from '@/components/demo-store'
import { usePreferences } from '@/components/preferences'
import { DisplayControls } from '@/components/display-controls'
import { UserMenu } from '@/components/auth/user-menu'
import { AssistantChat } from '@/components/assistant/assistant-chat'
import { t } from '@/lib/i18n'

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { showProjectList, state } = useDemoStore()
  const { language } = usePreferences()
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh bg-sidebar text-sidebar-foreground lg:block">
        <SidebarContent />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-card/95 px-3 py-2 backdrop-blur sm:px-4 lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen(true)}
            aria-label={t(language, 'Open navigation menu')}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          <span className="truncate text-sm font-semibold sm:text-base">AI Operations Assistant</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <DisplayControls compact />
          <UserMenu variant="header" />
        </div>
      </header>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 gap-0 border-0 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">{t(language, 'Navigation')}</SheetTitle>
          <SheetDescription className="sr-only">{t(language, 'Navigation menu and display settings')}</SheetDescription>
          <SidebarContent onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
      <main className="min-w-0 px-3 py-5 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
        <MarketTicker />
        <StorageNotice />
        {showProjectList ? (
          <ProjectStart />
        ) : state ? (
          children
        ) : (
          <div className="flex min-h-[50dvh] items-center justify-center text-muted-foreground" role="status">
            {t(language, 'Loading project…')}
          </div>
        )}
      </main>
      <AssistantChat />
    </div>
  )
}
