'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { History, LayoutDashboard, MailX, Files } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DemoBadge } from '@/components/demo-badge'
import { AboutConnectionDialog } from '@/components/about-connection-dialog'
import { ResetDemoDialog } from '@/components/reset-demo-dialog'

const NAV = [
  { href: '/', label: 'Overview', Icon: LayoutDashboard },
  { href: '/sources', label: 'Sources', Icon: Files },
  { href: '/reports', label: 'Report History', Icon: History },
]

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex flex-col gap-2 px-2 pt-2">
        <p className="text-base font-semibold text-sidebar-primary">AI Operations Assistant</p>
        <DemoBadge inverted className="self-start" />
      </div>

      <nav aria-label="Main">
        <ul className="flex flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-base transition-colors focus-visible:outline-2 focus-visible:outline-sidebar-ring',
                    active
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-3 border-t border-sidebar-border pt-4">
        <p className="flex items-center gap-2 px-2 text-sm text-sidebar-foreground/90">
          <MailX className="size-4" aria-hidden="true" />
          Outlook not connected
        </p>
        <AboutConnectionDialog />
        <ResetDemoDialog />
      </div>
    </div>
  )
}
