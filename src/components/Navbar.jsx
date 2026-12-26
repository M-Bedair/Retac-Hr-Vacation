import { departmentName } from '../i18n/format'
import './HeaderSearch.css'
import LogoutButton from './LogoutButton'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Search } from 'lucide-react'
import Avatar from './Avatar'
import LanguageToggle from './LanguageToggle'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import ThemeToggler from './ThemeToggler'

export default function Navbar({ title, onOpenMenu }) {
  const { employees, signOut } = useApp()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef(null)


  useEffect(() => {
    const onClick = (event) => {
      if (!searchRef.current?.contains(event.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return employees
      .filter((e) => e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q) || (e.department || '').toLowerCase().includes(q))
      .slice(0, 6)
  }, [employees, query])

  const openEmployee = (code) => {
    setQuery('')
    setSearchOpen(false)
    navigate(`/employees?employee=${encodeURIComponent(code)}`)
  }

  return (
    <header className="workspace-head flex min-h-[76px] flex-wrap shrink-0 items-center justify-between gap-1 px-2 sm:gap-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0  items-center gap-1 sm:gap-3">
        <button type="button" onClick={onOpenMenu} className="rounded-xl border border-line bg-surface p-2 text-ink-500 lg:hidden" aria-label={t('nav.openMenu')}>
          <Menu size={18} />
        </button>
        <h1 className="truncate text-[15px] font-extrabold tracking-tight text-ink-900 sm:text-[22px]">
          {title}
        </h1>
      </div>

        <div className="relative mx-auto max-lg:order-last max-lg:w-full" ref={searchRef}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false) }}
          onKeyDown={event => {
            const input = searchRef.current.querySelector('input')
            if (event.key === 'Escape') {
              input.focus()
              setSearchOpen(false)
              return
            }
            if (!results.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
            event.preventDefault()
            if (!searchOpen) return setSearchOpen(true)
            const items = [input, ...searchRef.current.querySelectorAll('button')]
            const delta = event.key === 'ArrowDown' ? 1 : -1
            items[(items.indexOf(event.target) + delta + items.length) % items.length].focus()
          }}>
          {/* From Uiverse.io by Lakshay-art */}
          <div className="hr-search">
            <span className="hr-halo" />
            {[1, 2, 3].map(n => <span key={n} className="hr-depth" />)}
            <span className="hr-light" />
            <span className="hr-edge" />
            <input
              value={query}
              onChange={event => {
                setQuery(event.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              aria-label={t('nav.search')}
              placeholder={t('nav.search')}
              className="w-full rounded-[10px] ps-11 pe-4 text-sm text-ink-900 placeholder:text-ink-500"
            />
            <Search size={20} className="pointer-events-none absolute start-3.5 top-3 text-ink-700" />
          </div>
          {searchOpen && results.length ? (
            <div className="absolute start-0 top-[52px] z-30 w-[300px] max-w-full overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
              {results.map((employee) => (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => openEmployee(employee.code)}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-start transition hover:bg-canvas"
                >
                  <Avatar name={employee.name} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink-900">{employee.name}</span>
                    <span className="block truncate text-[11px] text-ink-400">
                      {employee.code} · {departmentName(employee.department)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3 ">
        <ThemeToggler />
        <LanguageToggle />

        <div className="flex items-center gap-2">
          <span className="hidden lg:block text-xs font-bold sm:text-sm">{t("administrator")}</span>
          <div className="account-exit"><LogoutButton onClick={signOut} /></div>
        </div>
      </div>
    </header>
  )
}
