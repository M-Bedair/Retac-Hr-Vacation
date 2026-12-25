import GlareCard from '../components/GlareCard'
import { useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import Modal from '../components/Modal'
import LeaveBadge from '../components/LeaveBadge'
import Avatar from '../components/Avatar'
import { computeBalance } from '../lib/leaveRules'
import { chartColors } from '../lib/themeColors'
import { useTheme } from '../state/ThemeContext'
import { addMonths, daysInWindow, formatDate, isoOf, monthLabel, serviceYears, startOfMonth } from '../lib/date'
import { useI18n } from '../i18n/I18nContext'

function Tile({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-ink-900',
    good: 'text-success',
    bad: 'text-danger',
  }
  return (
    <GlareCard className="rounded-xl border border-line px-4 py-3">
      <p className="text-[11px] font-semibold text-ink-400">{label}</p>
      <p className={`mt-1 text-[19px] font-extrabold leading-none ${tones[tone]}`}>{value}</p>
    </GlareCard>
  )
}

export default function EmployeeModal({ employee, open, onClose, leaves, settings }) {
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const chart = chartColors(theme)
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()))

  // نحتفظ بآخر موظف عشان المحتوى ما يختفيش أثناء أنيميشن الإغلاق
  const lastEmployee = useRef(employee)
  if (employee) lastEmployee.current = employee
  const emp = lastEmployee.current

  const year = new Date().getFullYear()
  const balance = useMemo(() => (emp ? computeBalance(emp, leaves, settings, year) : null), [emp, leaves, settings, year])

  const monthLeaves = useMemo(() => {
    if (!emp) return []
    const start = isoOf(monthCursor)
    const end = isoOf(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0))
    return leaves
      .filter((l) => l.employeeId === emp.id && l.from <= end && l.to >= start)
      .sort((a, b) => (a.from < b.from ? -1 : 1))
      .map((l) => ({ ...l, daysInMonth: daysInWindow(l.from, l.to, start, end) }))
  }, [emp, leaves, monthCursor])

  const monthDays = monthLeaves.reduce((acc, l) => (l.type === 'official' ? acc : acc + l.daysInMonth), 0)
  const history = useMemo(() => {
    if (!emp) return []
    return leaves
      .filter((l) => l.employeeId === emp.id)
      .sort((a, b) => (a.from < b.from ? 1 : -1))
  }, [emp, leaves])

  if (!emp || !balance) return null

  const usedRatio = balance.usedPercent
  const over = balance.remaining < 0
  const currentMonth = monthLabel(monthCursor.getFullYear(), monthCursor.getMonth(), locale)

  return (
    <Modal open={open} onClose={onClose} title={emp.name} subtitle={`${emp.code} · ${emp.jobTitle} · ${emp.department}`} width="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar name={emp.name} size={42} />
          <div>
            <p className="text-sm font-bold text-ink-900">{emp.name}</p>
            <p className="text-[11px] text-ink-400">
              {t('employeeModal.joined', { date: formatDate(emp.joinDate, { locale }), years: serviceYears(emp.joinDate) })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip bg-surface text-ink-500">{t('employeeModal.annualDaysYear', { count: balance.annualEntitlement })}</span>
          <span className="chip bg-surface text-ink-500">{t('employeeModal.totalDaysYear', { count: balance.yearlyTotal })}</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label={t('employeeModal.totalEntitlement')} value={`${balance.yearlyTotal} ${t('d')}`} />
        <Tile label={t('employeeModal.usedThisYear')} value={`${balance.deducted} ${t('d')}`} />
        <Tile label={t('employeeModal.remaining')} value={`${balance.remaining} ${t('d')}`} tone={over ? 'bad' : 'good'} />
        <Tile label={t('employeeModal.daysUsedThisMonth')} value={`${monthDays} ${t('d')}`} />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap gap-1 items-center justify-between text-[11px] font-semibold text-ink-400">
          <span>{t('employeeModal.yearlyUsed')}</span>
          <span className={over ? 'text-danger' : 'text-ink-500'}>{t('employeeModal.ofDays', { used: balance.deducted, total: balance.yearlyTotal })}</span>
        </div>
        <div role="progressbar" aria-label={t('employeeModal.yearlyUsed')} aria-valuenow={usedRatio}
          aria-valuetext={t('employeeModal.ofDays', { used: balance.deducted, total: balance.yearlyTotal })}
          className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
          <div className="h-full rounded-full" style={{ width: `${usedRatio}%`, background: over ? chart.danger : chart.accent }} />
        </div>
        {over ? <p className="mt-1.5 text-[11px] font-semibold text-danger">{t('employeeModal.overBy', { count: Math.abs(balance.remaining) })}</p> : null}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h4 className="text-[13px] font-bold text-ink-900">{t('employeeModal.thisMonth')}</h4>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setMonthCursor((d) => addMonths(d, -1))} className="rounded-lg border border-line p-1.5 text-ink-500 hover:bg-canvas">
            <ChevronLeft size={14} className="rtl:rotate-180" />
          </button>
          <span className="min-w-[110px] text-center text-[12px] font-semibold text-ink-700">{currentMonth}</span>
          <button type="button" onClick={() => setMonthCursor((d) => addMonths(d, 1))} className="rounded-lg border border-line p-1.5 text-ink-500 hover:bg-canvas">
            <ChevronRight size={14} className="rtl:rotate-180" />
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-line">
        {monthLeaves.length ? (
          monthLeaves.map((leave) => (
            <div key={leave.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <div className="flex items-center gap-3">
                <LeaveBadge type={leave.type} />
                <span className="text-[13px] font-semibold text-ink-700">
                  {formatDate(leave.from, { locale })} → {formatDate(leave.to, { locale })}
                </span>
              </div>
              <span className="text-[12px] font-bold text-ink-900">
                {leave.daysInMonth} {t('d')} {leave.type === 'official' ? <span className="font-medium text-ink-400">{t('employeeModal.notDeducted')}</span> : null}
              </span>
            </div>
          ))
        ) : (
          <div className="flex items-center gap-2.5 px-4 py-6 text-[12px] text-ink-400">
            <CalendarDays size={16} />
            {t('employeeModal.noLeaveInMonth', { month: currentMonth })}
          </div>
        )}
      </div>

      <h4 className="mb-2 mt-6 text-[13px] font-bold text-ink-900">{t('employeeModal.history')}</h4>
      <div className="overflow-hidden rounded-xl border border-line">
        <table className="w-full text-start text-[12px]">
          <thead className="bg-canvas text-[11px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">
            <tr>
              <th className="px-4 py-2.5 font-semibold">{t('employeeModal.colType')}</th>
              <th className="px-4 py-2.5 font-semibold">{t('employeeModal.colFrom')}</th>
              <th className="px-4 py-2.5 font-semibold">{t('employeeModal.colTo')}</th>
              <th className="px-4 py-2.5 font-semibold">{t('employeeModal.colDays')}</th>
              <th className="px-4 py-2.5 font-semibold">{t('employeeModal.colNote')}</th>
            </tr>
          </thead>
          <tbody>
            {history.map((leave) => (
              <tr key={leave.id} className="border-t border-line">
                <td className="px-4 py-2.5">
                  <LeaveBadge type={leave.type} />
                </td>
                <td className="px-4 py-2.5 text-ink-700">{formatDate(leave.from, { locale })}</td>
                <td className="px-4 py-2.5 text-ink-700">{formatDate(leave.to, { locale })}</td>
                <td className="px-4 py-2.5 font-semibold text-ink-900">{leave.days}</td>
                <td className="px-4 py-2.5 text-ink-400">{leave.note || '—'}</td>
              </tr>
            ))}
            {history.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-400">
                  {t('employeeModal.noHistory')}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-2 text-[11px] text-ink-400 sm:grid-cols-2">
        <p>{t('employeeModal.summaryAnnual', { annual: balance.annualEntitlement, rest: balance.weeklyRest, total: balance.yearlyTotal })}</p>
        <p>{t('employeeModal.summaryCasual', { casual: balance.casualUsed, official: balance.officialUsed })}</p>
      </div>
    </Modal>
  )
}