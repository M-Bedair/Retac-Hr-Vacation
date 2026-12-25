import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '../state/ThemeContext'
import { useI18n } from '../i18n/I18nContext'

const icons = { light: Sun, system: Monitor, dark: Moon }

export default function ThemeToggler({ showLabel = false }) {
  const { selection, next, toggleTheme } = useTheme()
  const { t } = useI18n()
  const Icon = icons[selection]
  const label = t('nav.themeSwitch', {
    current: t('nav.' + selection),
    next: t('nav.' + next),
  })
  return (
    <button type="button" title={label} aria-label={label} onClick={toggleTheme}
      data-theme-selection={selection}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-700 transition-colors hover:border-brand-200 hover:text-accent">
      <Icon size={19} strokeWidth={2} aria-hidden="true" />
      {showLabel && t('nav.' + selection)}
    </button>
  )
}
