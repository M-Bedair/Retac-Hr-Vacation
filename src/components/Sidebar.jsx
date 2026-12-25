import { NavLink } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Menu, X, LayoutDashboard, BarChart3, CalendarCheck2, CalendarDays, LogOut, Settings, Users } from 'lucide-react'
import Avatar from './Avatar'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'

export const NAV_ITEMS = [
  { to: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/employees', key: 'nav.employees', icon: Users },
  { to: '/leaves', key: 'nav.leaves', icon: CalendarCheck2 },
  { to: '/calendar', key: 'nav.calendar', icon: CalendarDays },
  { to: '/reports', key: 'nav.reports', icon: BarChart3 },
  { to: '/settings', key: 'nav.settings', icon: Settings },
]

function Logo() {
  return (
    <div className="flex items-center justify-center lg:h-20">
      <img src='/logo.png' alt='logo-retac' className="rail-logo w-36 h-auto shrink-0 dark:rounded-xl dark:bg-white dark:p-1" />
    </div>
  )
}

export default function Sidebar({ open, onClose }) {
  const { user, signOut, mode } = useApp()
  const { t } = useI18n()
  const [pinned, setPinned] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const rail = useRef(null)

  useEffect(() => {
    if (!open) return
    const trigger = document.activeElement
    rail.current.querySelector('button').focus()
    return () => trigger?.focus()
  }, [open])

  function closeRail() {
    setPinned(false)
    setDismissed(true)
    onClose()
  }

  const roleLabel = !user?.role ? t('member') : user.role === 'Admin' ? t('admin') : user.role

  return (
    <>
      {open ? <div className="fixed inset-0 z-30 bg-scrim/30 lg:hidden" onClick={onClose} /> : null}
      <aside
        ref={rail}
        data-pinned={pinned}
        data-dismissed={dismissed}
        onPointerEnter={() => setDismissed(false)}
        onFocus={() => setDismissed(false)}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPinned(false)
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') closeRail()
          if (event.key !== 'Tab') return
          setDismissed(false)
          if (!open || window.matchMedia('(min-width: 1024px)').matches) return
          const buttons = event.currentTarget.querySelectorAll('button')
          const first = buttons[0]
          const last = buttons[buttons.length - 1]
          if (event.target === (event.shiftKey ? first : last)) {
            event.preventDefault()
            const next = event.shiftKey ? last : first
            next.focus()
          }
        }}
        className={`icon-rail fixed inset-y-0 start-0 z-40 flex w-[248px] flex-col overflow-x-hidden overflow-y-auto overscroll-contain border-e border-line bg-surface px-4 py-6 transition-transform duration-200 lg:px-3 lg:py-4 ${open ? '' : 'max-lg:invisible max-lg:-translate-x-full max-lg:rtl:translate-x-full'}`}
      >
        <button type="button" aria-label={t('close')} onClick={onClose} className="absolute end-2 top-2 rounded-xl p-2 text-ink-500 lg:hidden">
          <X size={20} />
        </button>
        <button type="button" className="rail-toggle rounded-xl p-3 text-ink-500" aria-label={t('nav.mainMenu')}
          aria-pressed={pinned} onClick={() => pinned ? closeRail() : setPinned(true)}>
          {pinned ? <X size={19} /> : <Menu size={19} />}
        </button>
        <div className="px-2">
          <Logo />
        </div>

        <p className="rail-label mb-2 mt-8 px-3 text-[11px] font-bold text-ink-300 ltr:uppercase ltr:tracking-[0.14em]">{t('nav.mainMenu')}</p>
        <nav aria-label={t('nav.mainMenu')} className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={t(key)}
              aria-label={t(key)}
              onClick={event => {
                if (event.detail) event.currentTarget.blur()
                setPinned(false)
                onClose()
              }}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${isActive ? 'bg-brand-50 font-bold text-accent' : 'font-medium text-ink-500 hover:bg-canvas hover:text-ink-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} strokeWidth={2} className={isActive ? 'shrink-0 text-accent' : 'shrink-0 text-ink-400'} />
                  <span className="rail-label">{t(key)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-6">
          <div title={mode === 'firebase' ? t('nav.firestore') : t('nav.demo')} className="mb-3 flex items-center gap-2 rounded-xl bg-canvas px-3 lg:px-[17px] py-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${mode === 'firebase' ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`} />
            <span className="rail-label text-[11px] font-semibold text-ink-500">{mode === 'firebase' ? t('nav.firestore') : t('nav.demo')}</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-line px-2.5 py-2 lg:px-1">
            <Avatar name={user?.displayName || t('member')} size={34} />
            <div className="rail-label min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-ink-900">{user?.displayName || t('member')}</p>
              <p className="truncate text-[11px] text-ink-400">{roleLabel}</p>
            </div>
            <button type="button" onClick={signOut} aria-label={t('nav.signOut')} className="rail-label rounded-lg p-1.5 text-ink-400 transition hover:bg-canvas hover:text-ink-700" title={t('nav.signOut')}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
