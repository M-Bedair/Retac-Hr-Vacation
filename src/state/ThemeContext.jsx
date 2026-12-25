import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export const THEME_STORAGE_KEY = 'metrixa-hr:theme:v1'
const ThemeContext = createContext(null)
const darkQuery = '(prefers-color-scheme: dark)'
const nextMode = { light: 'system', system: 'dark', dark: 'light' }

function storedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Follow the OS when storage is unavailable.
  }
  return 'system'
}

function systemTheme() {
  return window.matchMedia?.(darkQuery).matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [selection, setSelection] = useState(storedTheme)
  const [system, setSystem] = useState(systemTheme)
  const transition = useRef(null)
  const theme = selection === 'system' ? system : selection
  const next = nextMode[selection]

  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    const media = window.matchMedia?.(darkQuery)
    const refresh = () => setSystem(systemTheme())
    media?.addEventListener('change', refresh)
    refresh()
    return () => media?.removeEventListener('change', refresh)
  }, [])

  const toggleTheme = useCallback(() => {
    const apply = () => {
      setSelection(next)
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // The selection still applies in memory.
      }
    }
    const resolved = next === 'system' ? system : next
    transition.current?.skipTransition()
    if (theme === resolved || !document.startViewTransition ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }
    try {
      const current = document.startViewTransition(() => flushSync(apply))
      transition.current = current
      current.ready.catch(() => {}) // A newer selection can skip this snapshot.
      current.finished.finally(() => {
        if (transition.current === current) transition.current = null
      })
    } catch {
      apply()
    }
  }, [next, theme, system])

  const value = useMemo(() => ({ theme, selection, next, isDark: theme === 'dark', toggleTheme }),
    [theme, selection, next, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider')
  return context
}
