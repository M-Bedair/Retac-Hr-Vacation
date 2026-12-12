import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import { useI18n } from '../i18n/I18nContext'

const TITLE_KEYS = {
  '/employees': 'nav.employees',
  '/leaves': 'nav.leaves',
  '/calendar': 'nav.calendar',
  '/reports': 'nav.reports',
  '/settings': 'nav.settings',
}

export default function Layout() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useI18n()

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={t(TITLE_KEYS[pathname] || 'nav.dashboard')} onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-4 pb-10 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
