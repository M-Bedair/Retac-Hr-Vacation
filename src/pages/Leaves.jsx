import MagneticAction from '../components/MagneticAction'
import { useMemo, useState } from 'react'
import { CalendarPlus, Check, ChevronDown, Plus, Search, Trash2 } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import Avatar from '../components/Avatar'
import LeaveBadge from '../components/LeaveBadge'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { computeBalance, debitsAnnual, LEAVE_TYPES } from '../lib/leaveRules'
import { leaveStyle, useLeaveStyle } from '../lib/themeColors'
import { useTheme } from '../state/ThemeContext'
import { daysInclusive, daysInYear, formatDate, todayISO } from '../lib/date'

function leaveTypeLabel(t, value) {
  return value === 'official' ? t('leaveTypes.official') : t(`leaveTypes.${value}`)
}

function leaveTypeHelp(t, value) {
  if (value === 'annual') return t('leaveTypes.annualHelp')
  if (value === 'casual') return t('leaveTypes.casualHelp')
  return t('leaveTypes.officialHelp')
}

function EmployeeSelect({ employees, value, onChange }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = employees.find((employee) => employee.id === value)

  const options = employees.filter((employee) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return employee.name.toLowerCase().includes(q) || employee.code.toLowerCase().includes(q)
  })

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open} onClick={() => setOpen((prev) => !prev)}
        className="flex h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 text-start text-sm outline-none focus:border-brand-300"
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={selected.name} size={24} />
            <span className="truncate text-[13px] font-semibold text-ink-900">{selected.name}</span>
            <span className="shrink-0 text-[11px] text-ink-400">{selected.code}</span>
          </span>
        ) : (
          <span className="text-ink-300">{t('leaves.selectEmployee')}</span>
        )}
        <ChevronDown size={15} className="shrink-0 text-ink-400" />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute start-0 end-0 top-[48px] z-20 overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
            <div className="relative border-b border-line p-2">
              <Search size={14} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-300" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('leaves.typeNameOrCode')}
                className="h-9 w-full rounded-lg bg-canvas ps-8 pe-2 text-[13px] outline-none"
              />
            </div>
            <div className="max-h-[220px] overflow-y-auto py-1">
              {options.map((employee) => (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => {
                    onChange(employee.id)
                    setOpen(false)
                    setQuery('')
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-start transition hover:bg-canvas"
                >
                  <Avatar name={employee.name} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink-900">{employee.name}</span>
                    <span className="block truncate text-[11px] text-ink-400">
                      {employee.code} · {employee.department}
                    </span>
                  </span>
                  {employee.id === value ? <Check size={14} className="text-accent" /> : null}
                </button>
              ))}
              {options.length === 0 ? <p className="px-3 py-4 text-center text-[12px] text-ink-400">{t('leaves.noMatch')}</p> : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

function LeaveTypePicker({ value, onChange }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const meta = useLeaveStyle(value)

  return (
    <div className="relative flex h-[42px] items-center gap-2">
      <span className="chip" style={{ background: meta.soft, color: meta.color }}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
        {leaveTypeLabel(t, value)}
      </span>
      <button
        type="button"
        aria-expanded={open} onClick={() => setOpen((prev) => !prev)}
        title={t('leaves.chooseType')}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-brand-300 text-accent transition hover:bg-brand-50"
      >
        <Plus size={15} />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute start-0 top-[46px] z-20 w-[280px] overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
            {LEAVE_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => {
                  onChange(type.value)
                  setOpen(false)
                }}
                className="flex w-full items-start gap-2.5 px-3 py-2.5 text-start transition hover:bg-canvas"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: type.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink-900">{leaveTypeLabel(t, type.value)}</span>
                  <span className="block text-[11px] leading-snug text-ink-400">{leaveTypeHelp(t, type.value)}</span>
                </span>
                {type.value === value ? <Check size={14} className="mt-1 text-accent" /> : null}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

export default function Leaves() {
  const { employees, leaves, settings, addLeave, deleteLeave } = useApp()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const [employeeId, setEmployeeId] = useState('')
  const [type, setType] = useState('annual')
  const [from, setFrom] = useState(todayISO())
  const [to, setTo] = useState(todayISO())
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [busy, setBusy] = useState(false)

  const selected = employees.find((employee) => employee.id === employeeId)
  const days = daysInclusive(from, to)
  const year = days ? Number(to.slice(0, 4)) : new Date().getFullYear()
  const balance = selected ? computeBalance(selected, leaves, settings, year) : null
  const debit = debitsAnnual(type, settings) ? daysInYear(from, to, year) : 0
  const remainingAfter = balance ? balance.remaining - debit : null

  const rows = useMemo(() => {
    const running = new Map()
    const staff = new Map(employees.map((employee) => [employee.id, employee]))
    const sorted = [...leaves].sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
    const annotated = sorted.map((leave) => {
      const employee = staff.get(leave.employeeId)
      const days = daysInclusive(leave.from, leave.to)
      const year = days ? Number(leave.to.slice(0, 4)) : null
      if (days && debitsAnnual(leave.type, settings)) {
        for (let y = Number(leave.from.slice(0, 4)); y <= year; y++) {
          const key = leave.employeeId + ':' + y
          running.set(key, (running.get(key) || 0) + daysInYear(leave.from, leave.to, y))
        }
      }
      const used = running.get(leave.employeeId + ':' + year) || 0
      const entitlement = computeBalance(employee || {}, [], settings, year).yearlyTotal
      return { ...leave, days, year, balanceAfter: entitlement - used, employeeName: employee?.name || leave.employeeName, employeeCode: employee?.code || leave.employeeCode }
    })
    return annotated.sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : 0))
  }, [leaves, employees, settings])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setFlash('')
    if (!selected) return setError(t('leaves.errEmployee'))
    if (busy) return
    if (!from || !to || (!days && to >= from)) return setError(t('leaves.errDates'))
    if (to < from) return setError(t('leaves.errOrder'))

    setBusy(true)
    try {
      await addLeave({
        employeeId: selected.id,
        employeeCode: selected.code,
        employeeName: selected.name,
        department: selected.department,
        type,
        from,
        to,
        days,
      })
      setFlash(
        t('leaves.flash', {
          days,
          unit: days === 1 ? t('day') : t('days'),
          name: selected.name,
          remaining: remainingAfter,
          over: remainingAfter < 0 ? t('leaves.over') : '',
        }),
      )
      setEmployeeId('')
    } catch {
      setError(t('leaves.errSave'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={t('leaves.addTitle')} subtitle={t('leaves.addSub')} />
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label className="label">{t('leaves.employee')}</label>
              <EmployeeSelect employees={employees} value={employeeId} onChange={setEmployeeId} />
            </div>
            <div className="lg:col-span-2">
              <label className="label">{t('leaves.from')}</label>
              <input aria-label={t('leaves.from')} type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="input h-[42px]" />
            </div>
            <div className="lg:col-span-2">
              <label className="label">{t('leaves.to')}</label>
              <input aria-label={t('leaves.to')} type="date" value={to} onChange={(event) => setTo(event.target.value)} className="input h-[42px]" />
            </div>
            <div className="lg:col-span-2">
              <label className="label">{t('leaves.leaveType')}</label>
              <LeaveTypePicker value={type} onChange={setType} />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-[12px] font-semibold text-ink-500">
              <span>
                {t('leaves.length')}{' '}
                <span className="text-ink-900">
                  {days || 0} {days === 1 ? t('day') : t('days')}
                </span>
              </span>
              {balance ? (
                <>
                  <span>
                    {t('leaves.currentBalance')} ({year}){' '}
                    <span className="text-ink-900">
                      {balance.remaining} {t('d')}
                    </span>
                  </span>
                  <span>
                    {t('leaves.afterLeave')}{' '}
                    <span className={remainingAfter < 0 ? 'text-danger' : 'text-success'}>
                      {remainingAfter} {t('d')}
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-ink-400">{t('leaves.selectToSee')}</span>
              )}
              {type === 'official' ? <span className="text-success">{t('leaves.officialNotDeducted')}</span> : null}
            </div>
            <MagneticAction starBorder type="submit" disabled={busy} className="btn-primary">
              <CalendarPlus size={16} />
              {busy ? t('leaves.saving') : t('leaves.add')}
            </MagneticAction>
          </div>

          {error ? <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">{error}</p> : null}
          {flash ? <p className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">{flash}</p> : null}
        </form>
      </Card>

      <Card padded={false}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h3 className="text-[15px] font-bold text-ink-900">{t('leaves.records')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">{t('leaves.recordsSub', { count: leaves.length })}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {LEAVE_TYPES.map((item) => {
              const meta = leaveStyle(item.value, theme)
              return (
                <span key={item.value} className="chip" style={{ background: meta.soft, color: meta.color }}>
                  {leaveTypeLabel(t, item.value)}
                </span>
              )
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-start text-sm">
            <thead className="bg-canvas text-[11px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">
              <tr>
                <th className="px-5 py-3 font-semibold">{t('leaves.colEmployee')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colType')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colFrom')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colTo')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colDays')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colBalanceAfter')}</th>
                <th className="px-5 py-3 font-semibold">{t('leaves.colNote')}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((leave) => (
                <tr key={leave.id} className="border-t border-line">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={leave.employeeName} size={30} />
                      <div>
                        <p className="text-[13px] font-bold text-ink-900">{leave.employeeName}</p>
                        <p className="text-[11px] text-ink-400">{leave.employeeCode}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <LeaveBadge type={leave.type} />
                  </td>
                  <td className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.from, { locale })}</td>
                  <td className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.to, { locale })}</td>
                  <td className="px-5 py-3 text-[13px] font-semibold text-ink-900">{leave.days}</td>
                  <td className="px-5 py-3">
                    {leave.type === 'official' ? (
                      <span className="text-[12px] font-semibold text-ink-400">{t('leaves.notDeducted')}</span>
                    ) : (
                      <span className={`chip ${leave.balanceAfter < 0 ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                        {leave.balanceAfter} {t('d')} ({leave.year})
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-[12px] text-ink-400">{leave.note || '—'}</td>
                  <td className="px-5 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t('confirmDelete'))) deleteLeave(leave.id).catch(() => setError(t('writeFailed')))
                      }}
                      className="rounded-lg p-1.5 text-ink-300 transition hover:bg-danger-soft hover:text-danger"
                      title={t('leaves.deleteLeave')}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-ink-400">
                    {t('leaves.empty')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
