'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Language } from '@/lib/i18n'

type Theme = 'light' | 'dark'

type PreferencesValue = {
  language: Language
  theme: Theme
  favoriteIds: string[]
  setLanguage: (v: Language) => void
  toggleTheme: () => void
  toggleFavorite: (id: string) => void
  isFavorite: (id: string) => boolean
}

const KEY = 'ai-ops-assistant:preferences:v1'

const Context = createContext<PreferencesValue | null>(null)

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')
  // Dark theme by default on the first visit; a saved choice wins.
  const [theme, setTheme] = useState<Theme>('dark')
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY)
      if (raw) {
        const value = JSON.parse(raw) as { language?: Language; theme?: Theme; favoriteIds?: string[] }
        if (value.language === 'en' || value.language === 'uk') setLanguageState(value.language)
        if (value.theme === 'light' || value.theme === 'dark') setTheme(value.theme)
        if (Array.isArray(value.favoriteIds)) setFavoriteIds(value.favoriteIds.filter((id) => typeof id === 'string'))
      }
    } catch {
      /* Keep safe defaults when storage is unavailable or invalid. */
    }
    setReady(true)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.lang = language
    document.documentElement.style.colorScheme = theme
    if (!ready) return
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ language, theme, favoriteIds }))
    } catch {
      /* Preferences remain active for this session. */
    }
  }, [language, theme, favoriteIds, ready])

  const setLanguage = useCallback((value: Language) => setLanguageState(value), [])
  const toggleTheme = useCallback(() => setTheme((value) => (value === 'light' ? 'dark' : 'light')), [])
  const toggleFavorite = useCallback(
    (id: string) =>
      setFavoriteIds((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id])),
    [],
  )
  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds])
  const value = useMemo(
    () => ({ language, theme, favoriteIds, setLanguage, toggleTheme, toggleFavorite, isFavorite }),
    [language, theme, favoriteIds, setLanguage, toggleTheme, toggleFavorite, isFavorite],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function usePreferences() {
  const value = useContext(Context)
  if (!value) throw new Error('usePreferences must be used within PreferencesProvider')
  return value
}
