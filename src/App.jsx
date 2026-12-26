import {PersonalView} from './components/AdminPanels'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import { lazy, Suspense, useRef } from 'react'
import Leaves from './pages/Leaves'
import CalendarPage from './pages/CalendarPage'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import { useApp } from './state/AppContext'
import { useI18n } from './i18n/I18nContext'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Employees = lazy(() => import('./pages/Employees'))

function Protected({ children }) {
  const { user, authReady, restricted, loading, failed, signOut } = useApp()
  const { t } = useI18n()
  const location = useLocation()
  // Restore a protected entry URL only for a fresh session, never after sign-out.
  const hadSession = useRef(false)
  if (user) hadSession.current = true
  if (!authReady || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-600" />
          <p className="text-xs font-semibold text-ink-400">{t('loadingWorkspace')}</p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace state={hadSession.current ? null : { from: location.pathname + location.search + location.hash }} />
  if (failed) return (
    <main className="grid min-h-screen place-content-center gap-4 p-5">
      <p role="alert">{t('readFailed')}</p>
      <button className="btn-primary" onClick={() => window.location.reload()}>{t('retry')}</button>
      <button className="btn-ghost" onClick={signOut}>{t('nav.signOut')}</button>
    </main>
  )
  if(restricted) return <PersonalView/>
  return <Suspense fallback={<p role="status">{t('loadingWorkspace')}</p>}>{children}</Suspense>
}

export default function App() {
  const {mode}=useApp()
  const {t}=useI18n()
  if(mode==="unavailable") return <main className="grid min-h-screen place-content-center gap-4"><p role="alert">{t("readFailed")}</p><button className="btn-primary" onClick={()=>location.reload()}>{t("retry")}</button></main>
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/leaves" element={<Leaves />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
