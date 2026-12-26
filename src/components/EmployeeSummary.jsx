import { digits } from '../i18n/format'
// From Uiverse.io by ElSombrero2
import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { formatDate, serviceYears } from '../lib/date'
import Avatar from './Avatar'
import './EmployeeSummary.css'

export default function EmployeeSummary({ employee, balance }) {
  const { t, locale } = useI18n()
  const [preview, setPreview] = useState(false)
  const [pinned, setPinned] = useState(false)
  const flipped = pinned || preview
  const values = [
    ['annual', balance.annualEntitlement],
    ['rest', balance.weeklyRest],
    ['totalEntitlement', balance.yearlyTotal],
    ['usedThisYear', balance.deducted],
    ['remaining', balance.remaining],
  ]
  return (
    <button type="button" className="employee-summary" aria-pressed={flipped}
      aria-label={t('employeeModal.flip')} aria-describedby="profile-summary-visible"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !pinned && window.matchMedia('(hover:hover) and (pointer:fine)').matches) setPreview(true)
      }}
      onPointerLeave={() => setPreview(false)} onPointerCancel={() => setPreview(false)}
      onClick={() => { setPreview(false); setPinned(!flipped) }}>
      <span className="summary-turn">
        <span className="summary-face summary-person" aria-hidden={flipped} id={flipped ? undefined : 'profile-summary-visible'}>
          <Avatar name={employee.name} size={42} />
          <span className="min-w-0 flex-1">
            <strong className="block text-sm">{employee.name}</strong>
            <span className="block text-xs text-ink-700"><bdi>{employee.code}</bdi> · {employee.jobTitle}</span>
            <span className="block text-[11px] text-ink-500">
              {t('employeeModal.joined', { date: formatDate(employee.joinDate, { locale }), years: serviceYears(employee.joinDate) })}
            </span>
          </span>
        </span>
        <span className="summary-face summary-leave" aria-hidden={!flipped} id={flipped ? 'profile-summary-visible' : undefined}>
          {values.map(([key, value]) => (
            <span key={key}>
              {t('employeeModal.' + key)}
              <strong className="block text-sm text-ink-900"><bdi>{digits(value,locale)}</bdi> {t('d')}</strong>
            </span>
          ))}
        </span>
      </span>
      <RefreshCw size={15} aria-hidden="true" className="absolute end-3 top-1/2 -translate-y-1/2 text-accent" />
    </button>
  )
}
