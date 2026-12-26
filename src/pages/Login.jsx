/* From Uiverse.io by zanina-yassine - https://uiverse.io/zanina-yassine/light-dragonfly-12
   MIT License, Copyright (c) zanina-yassine (Yassine Zanina) */
import './Login.css'
import SignInLoader from '../components/SignInLoader'
import PixelTrail from '../components/PixelTrail'
import ThemeToggler from '../components/ThemeToggler'
import MagneticAction from '../components/MagneticAction'

import { useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import LanguageToggle from '../components/LanguageToggle'

export default function Login() {
  const { signIn, user } = useApp()
  const { t, locale } = useI18n()
  const from = useLocation().state?.from
  const destination = typeof from === 'string' && /^\/(dashboard|employees|leaves|calendar|reports|settings)\/?([?#]|$)/.test(from)
    ? from
    : '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [visible, setVisible] = useState(false)
  const [remember, setRemember] = useState(false)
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
      await signIn(email.trim(), password, remember)
    } catch {
      setError(t('login.error'))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const greeting = locale === "ar" ? "مرحبًا بعودتك" : "Welcome Back"

  return (
    <main className="login-page relative isolate bg-white dark:bg-canvas">
      <PixelTrail />
      <header data-trail-exclude className="relative z-10 flex justify-self-end gap-2 px-5 py-3 lg:col-span-2">
        <LanguageToggle />
        <ThemeToggler />
      </header>
      <section className="login-brand relative flex items-center justify-center px-4 py-4">
        <div data-trail-exclude className="relative z-10 w-full max-w-lg flex justify-center flex-col items-center">
          <img
            src="/logo.png"
            alt="RETAC El Arish Resort"
            className="mb-5 lg:mb-10 h-auto w-28 object-contain lg:w-64 retac-logo"
          />

          <div className='text-center'>
            <h1 lang={locale} dir="auto" aria-label={greeting} className="login-greeting text-3xl lg:text-4xl font-extrabold tracking-tight text-[#102A4C] dark:text-ink-900 lg:text-5xl">
              {Array.from(locale==="ar" ? greeting.split(" ") : greeting, (letter, index) => (
                <span key={index} aria-hidden="true" style={{ animationDelay: `${index * 80}ms` }}>
                  {locale==="ar" ? " "+letter+" " : letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
            </h1>

            <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[#C49A45]" />
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center px-4 py-4">
        <div data-trail-exclude className="sign-in-card relative z-10">
          <div className="sign-in-title">
            <h2>{t('login.title')}</h2>
            <p className="sr-only">{t('login.subtitle')}</p>
          </div>

          <form aria-busy={busy} onSubmit={submit}>
            <div className="sign-in-field">
              <label className="sr-only" htmlFor="email">{t('login.email')}</label>
              <EmailIcon />
              <input
                id="email" disabled={busy} name="email" type="email" autoComplete="username" dir="ltr"
                value={email} onChange={event => setEmail(event.target.value)}
                placeholder={t('login.email')} required
              />
            </div>
            <div className="sign-in-field">
              <label className="sr-only" htmlFor="password">{t('login.password')}</label>
              <PasswordIcon />
              <input
                id="password" disabled={busy} name="password" type={visible ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={event => setPassword(event.target.value)}
                placeholder={t('login.password')} required
              />
              <button type="button" disabled={busy} className="sign-in-reveal"
                aria-label={t('login.showPassword')} aria-pressed={visible} onClick={() => setVisible(value => !value)}>
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={remember} disabled={busy} autoComplete="off"
                aria-describedby="remember-help" className="h-4 w-4 accent-blue-600"
                onChange={event => setRemember(event.target.checked)} />
              {t('login.remember')}
            </label>
            <span id="remember-help" className="sr-only">{t('login.rememberHelp')}</span>
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs font-semibold text-red-600 dark:bg-danger-soft dark:text-danger">
                {error}
              </p>
            )}
            <MagneticAction type="submit" disabled={busy} className="sign-in-submit disabled:cursor-not-allowed disabled:opacity-60">
              {/* From Uiverse.io by MuhammadHasann */}
              {[1, 2, 3, 4, 5, 6].map(n => (
                <svg key={n} className="login-spark" aria-hidden="true" viewBox="0 0 784.11 815.53">
                  <path d="M392.05 0c-20.9,210.08 -184.06,378.41 -392.05,407.78 207.96,29.37 371.12,197.68 392.05,407.74 20.93,-210.06 184.09,-378.37 392.05,-407.74 -207.98,-29.38 -371.16,-197.69 -392.06,-407.78z" />
                </svg>
              ))}
              {busy ? t('login.submitting') : t('login.submit')}
            </MagneticAction>
          </form>

          <p className="sign-in-note"><bdi>RETAC HR</bdi> · {t('footer.name')}</p>
          {busy && <SignInLoader label={t('login.submitting')} />}
        </div>
      </section>

    </main>
  )
}

function EmailIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" height="24" width="24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="sign-in-icon">
      <path strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" stroke="currentColor" d="M7 8.5L9.94202 10.2394C11.6572 11.2535 12.3428 11.2535 14.058 10.2394L17 8.5" />
      <path strokeLinejoin="round" strokeWidth="1.5" stroke="currentColor" d="M2.01577 13.4756C2.08114 16.5412 2.11383 18.0739 3.24496 19.2094C4.37608 20.3448 5.95033 20.3843 9.09883 20.4634C11.0393 20.5122 12.9607 20.5122 14.9012 20.4634C18.0497 20.3843 19.6239 20.3448 20.7551 19.2094C21.8862 18.0739 21.9189 16.5412 21.9842 13.4756C22.0053 12.4899 22.0053 11.5101 21.9842 10.5244C21.9189 7.45886 21.8862 5.92609 20.7551 4.79066C19.6239 3.65523 18.0497 3.61568 14.9012 3.53657C12.9607 3.48781 11.0393 3.48781 9.09882 3.53656C5.95033 3.61566 4.37608 3.65521 3.24495 4.79065C2.11382 5.92608 2.08114 7.45885 2.01576 10.5244C1.99474 11.5101 1.99475 12.4899 2.01577 13.4756Z" />
    </svg>
  )
}

function PasswordIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" height="24" width="24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="sign-in-icon">
      <path strokeLinecap="round" strokeWidth="1.5" stroke="currentColor" d="M18 11.0041C17.4166 9.91704 16.273 9.15775 14.9519 9.0993C13.477 9.03404 11.9788 9 10.329 9C8.67911 9 7.18091 9.03404 5.70604 9.0993C3.95328 9.17685 2.51295 10.4881 2.27882 12.1618C2.12602 13.2541 2 14.3734 2 15.5134C2 16.6534 2.12602 17.7727 2.27882 18.865C2.51295 20.5387 3.95328 21.8499 5.70604 21.9275C6.42013 21.9591 7.26041 21.9834 8 22" />
      <path strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" stroke="currentColor" d="M6 9V6.5C6 4.01472 8.01472 2 10.5 2C12.9853 2 15 4.01472 15 6.5V9" />
      <path fill="currentColor" d="M21.2046 15.1045L20.6242 15.6956V15.6956L21.2046 15.1045ZM21.4196 16.4767C21.7461 16.7972 22.2706 16.7924 22.5911 16.466C22.9116 16.1395 22.9068 15.615 22.5804 15.2945L21.4196 16.4767ZM18.0228 15.1045L17.4424 14.5134V14.5134L18.0228 15.1045ZM18.2379 18.0387C18.5643 18.3593 19.0888 18.3545 19.4094 18.028C19.7299 17.7016 19.7251 17.1771 19.3987 16.8565L18.2379 18.0387ZM14.2603 20.7619C13.7039 21.3082 12.7957 21.3082 12.2394 20.7619L11.0786 21.9441C12.2794 23.1232 14.2202 23.1232 15.4211 21.9441L14.2603 20.7619ZM12.2394 20.7619C11.6914 20.2239 11.6914 19.358 12.2394 18.82L11.0786 17.6378C9.86927 18.8252 9.86927 20.7567 11.0786 21.9441L12.2394 20.7619ZM12.2394 18.82C12.7957 18.2737 13.7039 18.2737 14.2603 18.82L15.4211 17.6378C14.2202 16.4587 12.2794 16.4587 11.0786 17.6378L12.2394 18.82ZM14.2603 18.82C14.8082 19.358 14.8082 20.2239 14.2603 20.7619L15.4211 21.9441C16.6304 20.7567 16.6304 18.8252 15.4211 17.6378L14.2603 18.82ZM20.6242 15.6956L21.4196 16.4767L22.5804 15.2945L21.785 14.5134L20.6242 15.6956ZM15.4211 18.82L17.8078 16.4767L16.647 15.2944L14.2603 17.6377L15.4211 18.82ZM17.8078 16.4767L18.6032 15.6956L17.4424 14.5134L16.647 15.2945L17.8078 16.4767ZM16.647 16.4767L18.2379 18.0387L19.3987 16.8565L17.8078 15.2945L16.647 16.4767ZM21.785 14.5134C21.4266 14.1616 21.0998 13.8383 20.7993 13.6131C20.4791 13.3732 20.096 13.1716 19.6137 13.1716V14.8284C19.6145 14.8284 19.619 14.8273 19.6395 14.8357C19.6663 14.8466 19.7183 14.8735 19.806 14.9391C19.9969 15.0822 20.2326 15.3112 20.6242 15.6956L21.785 14.5134ZM18.6032 15.6956C18.9948 15.3112 19.2305 15.0822 19.4215 14.9391C19.5091 14.8735 19.5611 14.8466 19.5879 14.8357C19.6084 14.8273 19.6129 14.8284 19.6137 14.8284V13.1716C19.1314 13.1716 18.7483 13.3732 18.4281 13.6131C18.1276 13.8383 17.8008 14.1616 17.4424 14.5134L18.6032 15.6956Z" />
    </svg>
  )
}
import './InsetLogin.css'
