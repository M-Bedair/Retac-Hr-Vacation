import { useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import Sidebar, { NAV_ITEMS } from './Sidebar'
import Navbar from './Navbar'
import { useI18n } from '../i18n/I18nContext'

export default function Layout() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const content = useRef(null)
  const { t } = useI18n()

  return (
    <div className="flex min-h-screen bg-canvas lg:ps-[68px]">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={t(NAV_ITEMS.find((item) => item.to === pathname.replace(/\/$/, ''))?.key || 'nav.dashboard')} onOpenMenu={() => setMenuOpen(true)} />
        <main ref={content} tabIndex={-1} className="focus:outline-none flex-1 px-4 pb-10 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <Footer content={content} />
      </div>
    </div>
  )
}

function Footer({ content }) {
  const { t } = useI18n()

  function returnToTop(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    content.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  return (
    <footer className="retac-footer mx-4 mb-5 flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface px-3 py-5 text-center text-ink-700 sm:mx-6 sm:px-6 lg:mx-8">
      <img src="/logo.png" alt="RETAC El Arish Resort" className="w-24 dark:rounded-lg dark:bg-white dark:p-1" />
      <ul aria-label={t('footer.shortcuts')} className="grid grid-cols-3 gap-2 min-[360px]:grid-cols-6 sm:gap-3">
        {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} onClick={returnToTop} title={t(key)} aria-label={t(key)}
              className="footer-icon relative grid h-11 w-11 place-items-center rounded-full border border-line bg-surface">
              <Icon size={19} aria-hidden="true" />
            </NavLink>
          </li>
        ))}
      </ul>
      <hr className="w-full max-w-screen-sm border-0" />
      <div className="flex w-full flex-col-reverse items-center justify-between gap-2 text-[13px] sm:flex-row">
        <p>© {new Date().getFullYear()} <bdi>RETAC HR</bdi> · {t('footer.name')}</p>
        <button type="button" className="relative py-1 font-semibold" onClick={returnToTop}>{t('footer.top')}</button>
      </div>
    </footer>
  )
}
