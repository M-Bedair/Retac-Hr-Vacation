import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar, { NAV_ITEMS } from './Sidebar'
import Navbar from './Navbar'
import { useI18n } from '../i18n/I18nContext'

export default function Layout() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useI18n()

  return (
    <div className="flex min-h-screen bg-canvas lg:ps-[68px]">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={t(NAV_ITEMS.find((item) => item.to === pathname.replace(/\/$/, ''))?.key || 'nav.dashboard')} onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-4 pb-10 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
