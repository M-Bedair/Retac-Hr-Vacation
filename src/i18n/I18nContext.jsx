import {digits,localTemplate} from './format'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { dictionaries } from './translations'

const STORAGE_KEY = 'hr-locale'
const I18nContext = createContext(null)

function lookup(dict, key) {
  return key.split('.').reduce((acc, part) => (acc && acc[part] != null ? acc[part] : undefined), dict)
}

function interpolate(value, vars) {
  if (!vars) return value
  return String(value).replace(/\{(\w+)\}/g, (_, name) => (vars[name] == null ? `{${name}}` : String(vars[name])))
}

function readStoredLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'ar' || saved === 'en') return saved
  } catch {
    /* ignore */
  }
  return 'en'
}

export function I18nProvider({ children }) {
  const [locale, setLocale] = useState(readStoredLocale)

  useEffect(() => {
    const dict = dictionaries[locale] || dictionaries.en
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    document.title = dict.appTitle
    try {
      localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      /* ignore */
    }
  }, [locale])

  const t = useCallback(
    (key, vars) => {
      const raw = lookup(dictionaries[locale], key) ?? lookup(dictionaries.en, key) ?? key
      return interpolate(localTemplate(raw,vars,locale),Object.fromEntries(Object.entries(vars||{}).map(([k,v])=>[k,v!=null&&/^-?[0-9]+([.][0-9]+)?$/.test(String(v))?digits(v,locale):v])))
    },
    [locale],
  )

  const toggleLocale = useCallback(() => {
    setLocale((current) => (current === 'en' ? 'ar' : 'en'))
  }, [])

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t,
      num:v=>digits(v,locale),
      isRtl: locale === 'ar',
    }),
    [locale, toggleLocale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used inside I18nProvider')
  return context
}
