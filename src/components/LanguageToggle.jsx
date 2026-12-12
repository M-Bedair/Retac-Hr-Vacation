import { Languages } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'

export default function LanguageToggle() {
  const { locale, toggleLocale, t } = useI18n()

  return (
    <button
      type="button"
      onClick={toggleLocale}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-[12px] font-bold text-ink-700 transition hover:border-brand-200 hover:text-accent"
      aria-label={t('nav.switchLanguage')}
    >
      <Languages size={15} />
      {locale === 'en' ? 'عربي' : 'EN'}
    </button>
  )
}
