'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function DisplayControls({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, theme, toggleTheme } = usePreferences()
  return (
    <div className={cn('flex items-center gap-2', compact ? 'gap-1' : 'flex-col items-stretch')}>
      <div className="flex items-center justify-between gap-2">
        {!compact && <span className="text-sm text-sidebar-foreground/75">{t(language, 'Language')}</span>}
        <div
          className="inline-flex rounded-md border border-sidebar-border p-0.5"
          role="group"
          aria-label={t(language, 'Language')}
        >
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={language === 'en'}
            aria-label={t(language, 'English')}
            onClick={() => setLanguage('en')}
            className={cn(
              'h-8 px-2 text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              language === 'en' && 'bg-sidebar-accent text-sidebar-accent-foreground',
            )}
          >
            EN
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={language === 'uk'}
            aria-label={t(language, 'Ukrainian')}
            onClick={() => setLanguage('uk')}
            className={cn(
              'h-8 px-2 text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              language === 'uk' && 'bg-sidebar-accent text-sidebar-accent-foreground',
            )}
          >
            UA
          </Button>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        className="justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        onClick={toggleTheme}
        aria-label={t(language, theme === 'light' ? 'Dark theme' : 'Light theme')}
      >
        {theme === 'light' ? (
          <Moon className="size-4" aria-hidden="true" />
        ) : (
          <Sun className="size-4" aria-hidden="true" />
        )}
        {!compact && t(language, theme === 'light' ? 'Dark theme' : 'Light theme')}
      </Button>
    </div>
  )
}
