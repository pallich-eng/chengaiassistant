'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { History, LayoutDashboard, MailX, Files } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/lib/i18n'
import { usePreferences } from '@/components/preferences'
import { DisplayControls } from '@/components/display-controls'
import { DemoBadge } from '@/components/demo-badge'
import { ProjectSwitcher } from '@/components/projects/project-switcher'
import { useDemoStore } from '@/components/demo-store'
import { AboutConnectionDialog } from '@/components/about-connection-dialog'
import { ResetDemoDialog } from '@/components/reset-demo-dialog'
import { CloudStatusIndicator } from '@/components/cloud-status'

const NAV = [
  { href: '/', key: 'Overview', Icon: LayoutDashboard },
  { href: '/sources', key: 'Sources', Icon: Files },
  { href: '/reports', key: 'Report History', Icon: History },
]

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { language } = usePreferences()
  const { ready, activeProject } = useDemoStore()
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex flex-col gap-2 px-2 pt-2">
        <p className="text-base font-semibold text-sidebar-primary">AI Operations Assistant</p>
        {activeProject?.isDemo && <DemoBadge inverted className="self-start" />}
      </div>
      {ready && <ProjectSwitcher onNavigate={onNavigate} />}
      <nav aria-label={t(language, 'Main navigation')}>
        <ul className="flex flex-col gap-1">
          {NAV.map(({ href, key, Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-base transition-all duration-200 focus-visible:outline-2 focus-visible:outline-sidebar-ring',
                    active
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-sm'
                      : 'text-sidebar-foreground/80 hover:translate-x-0.5 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {t(language, key)}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="flex flex-col gap-3 border-t border-sidebar-border pt-4">
        <CloudStatusIndicator />
        <p className="flex items-center gap-2 px-2 text-sm text-sidebar-foreground/90">
          <MailX className="size-4" aria-hidden="true" />
          {t(language, 'Outlook not connected')}
        </p>
        <AboutConnectionDialog />
        {activeProject?.isDemo && <ResetDemoDialog />}
      </div>
      <div className="mt-auto border-t border-sidebar-border pt-4">
        <DisplayControls />
      </div>
    </div>
  )
}
