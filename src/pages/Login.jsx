import './Login.css'
import PixelTrail from '../components/PixelTrail'
import ThemeToggler from '../components/ThemeToggler'
import MagneticAction from '../components/MagneticAction'

import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Lock, Mail } from 'lucide-react'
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
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={destination} replace />

  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)

    try {
      await signIn(email.trim(), password)
    } catch {
      setError(t('login.error'))
    } finally {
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
      <section className="flex min-h-[480px] items-center justify-center bg-white px-5 py-6 lg:py-12 lg:min-h-screen lg:bg-[#F4F5F7] dark:bg-canvas lg:dark:bg-canvas lg:px-10">

        <div data-trail-exclude className="sign-in-card relative z-10">
          <div className="text-center">
            <div aria-hidden="true" className="sign-in-mark mx-auto grid place-items-center text-white">
              <Lock size={21} />
            </div>
            <h2 className="login-shimmer mx-auto mt-3.5 w-fit text-[22px] font-extrabold tracking-tight">
              {t('login.title')}
            </h2>
            <p className="mt-1 text-sm text-ink-700">{t('login.subtitle')}</p>
          </div>

          <form onSubmit={submit} className="mt-[22px] space-y-[13px]">
            <div className="sign-in-field">
              <Mail size={18} aria-hidden="true" />
              <input
                id="email" name="email" type="email" autoComplete="username" dir="ltr"
                value={email} onChange={event => setEmail(event.target.value)}
                placeholder=" " required
              />
              <label htmlFor="email">{t('login.email')}</label>
            </div>
            <div className="sign-in-field">
              <Lock size={18} aria-hidden="true" />
              <input
                id="password" name="password" type="password" autoComplete="current-password"
                value={password} onChange={event => setPassword(event.target.value)}
                placeholder=" " required
              />
              <label htmlFor="password">{t('login.password')}</label>
            </div>

            {/* Error */}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-600 dark:bg-danger-soft dark:text-danger">
                {error}
              </p>
            )}

            {/* Submit */}
            <MagneticAction starBorder
              type="submit"
              disabled={busy}
              className="sign-in-submit flex h-[50px] w-full items-center justify-center gap-3 rounded-xl text-[15px] font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? t('login.submitting') : t('login.submit')}

              <ArrowRight
                size={18}
                className="rtl:rotate-180"
              />
            </MagneticAction>

          </form>

          <div className="mt-5 flex items-center justify-center gap-2 border-t border-line pt-4">
            <LanguageToggle />
            <ThemeToggler />
          </div>

        </div>
      </section>

    </main>
  )
}
