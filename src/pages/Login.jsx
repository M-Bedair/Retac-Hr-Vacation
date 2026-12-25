import './Login.css'
import SignInLoader from '../components/SignInLoader'
import PixelTrail from '../components/PixelTrail'
import ThemeToggler from '../components/ThemeToggler'
import MagneticAction from '../components/MagneticAction'

import { useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import LanguageToggle from '../components/LanguageToggle'

export default function Login() {
  const { signIn, user } = useApp()
  const { t } = useI18n()
  const from = useLocation().state?.from
  const destination = typeof from === 'string' && /^\/(dashboard|employees|leaves|calendar|reports|settings)\/?([?#]|$)/.test(from)
    ? from
    : '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [visible, setVisible] = useState(false)
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={destination} replace />

  const submit = async (event) => {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setError('')
    setBusy(true)

    try {
      await signIn(email.trim(), password)
    } catch {
      setError(t('login.error'))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const greeting = "Welcome Back"

  return (
    <main className="relative isolate min-h-screen bg-[#F8F9FA] dark:bg-canvas lg:grid lg:grid-cols-2">

      <PixelTrail />
      {/* Left Side - Branding */}
      <section className="relative flex min-h-[240px] flex-col items-center justify-center overflow-hidden px-8 py-12 lg:min-h-screen lg:items-start lg:px-16 xl:px-24">

        <div data-trail-exclude className="relative z-10 w-full max-w-lg flex justify-center flex-col items-center">
          <img
            src="/logo.png"
            alt="RETAC El Arish Resort"
            className="mb-6 lg:mb-14 h-auto w-40 sm:w-52 object-contain lg:w-64 dark:rounded-xl dark:bg-white dark:p-2 "
          />

          <div className='text-center'>
            <h1 lang="en" dir="ltr" aria-label={greeting} className="login-greeting text-4xl font-extrabold tracking-tight text-[#102A4C] dark:text-ink-900 lg:text-5xl">
              {Array.from(greeting, (letter, index) => (
                <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 80}ms` }}>
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
            </h1>

            <p lang="en" dir="ltr" className="login-shimmer mt-5 inline-block text-xl font-bold leading-8 lg:text-2xl">
              Sign in to HR
            </p>

            <div className="mt-7 h-1.5 w-20 rounded-full bg-[#C49A45]" />
          </div>
        </div>

        {/* Subtle decorative shapes */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full border border-[#E9EBEF] dark:border-line" />
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full border border-[#E9EBEF] dark:border-line" />

        <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full border border-[#E9EBEF] dark:border-line" />

      </section>

      {/* Right Side - Login Form */}
      <section className="sign-in-panel flex items-center justify-center px-4 py-8 lg:min-h-screen lg:px-10">

        <div data-trail-exclude className="sign-in-card relative z-10">
          <div className="text-center">
            <div aria-hidden="true" className="sign-in-mark mx-auto grid place-items-center text-white">
              R
            </div>
            <h2 className="login-shimmer mx-auto mt-3.5 w-fit text-[21px] font-extrabold leading-[29px] tracking-[-.02em]">
              {t('login.title')}
            </h2>
            <p className="mt-[5px] text-[13.5px] leading-[17px] text-ink-500">{t('login.subtitle')}</p>
          </div>

          <form aria-busy={busy} onSubmit={submit} className="mt-[22px]">
            <div className="sign-in-field">
              <input
                id="email" disabled={busy} name="email" type="email" autoComplete="username" dir="ltr"
                value={email} onChange={event => setEmail(event.target.value)}
                placeholder=" " required
              />
              <label htmlFor="email">{t('login.email')}</label>
            </div>
            <div className="sign-in-field">
              <input
                id="password" disabled={busy} name="password" type={visible ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={event => setPassword(event.target.value)}
                placeholder=" " required
              />
              <label htmlFor="password">{t('login.password')}</label>
            </div>

            <label className="relative mt-3.5 flex w-fit cursor-pointer items-center gap-2 text-[13px] leading-[18px] text-ink-700">
              <input disabled={busy} type="checkbox" className="peer sr-only" checked={visible} onChange={event => setVisible(event.target.checked)} />
              <span className="grid h-[18px] w-[18px] place-items-center rounded-md border border-ink-400 text-transparent peer-checked:border-transparent peer-checked:bg-accent peer-checked:text-surface peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2">
                <Check size={13} strokeWidth={3} aria-hidden="true" />
              </span>
              {t('login.showPassword')}
            </label>

            {/* Error */}
            {error && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600 dark:bg-danger-soft dark:text-danger">
                {error}
              </p>
            )}

            {/* Submit */}
            <MagneticAction starBorder
              type="submit"
              disabled={busy}
              className="sign-in-submit mt-[18px] flex h-[50px] w-full items-center justify-center gap-3 rounded-xl text-[15px] font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? t('login.submitting') : t('login.submit')}

            </MagneticAction>

          </form>

          <div className="sign-in-divider">{t('login.preferences')}</div>
          <div className="sign-in-options" inert={busy ? '' : undefined}>
            <LanguageToggle />
            <ThemeToggler showLabel />
          </div>
          <p className="mt-[18px] text-center text-[13px] leading-[18px] text-ink-500">
            <bdi>RETAC HR</bdi> · {t('footer.name')}
          </p>
          {busy && <SignInLoader label={t('login.submitting')} />}
        </div>
      </section>

    </main>
  )
}
