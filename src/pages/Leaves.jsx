import { digits, departmentName, quantity } from '../i18n/format'
import DateField from '../components/DateField'
import CreditForm from '../components/CreditForm'
import Modal from '../components/Modal'
import { SectionHeading, SectionSearch } from '../components/SectionHeading'
import DeleteAction from '../components/DeleteAction'
import MagneticAction from '../components/MagneticAction'
import { useMemo, useState, useRef } from 'react'
import { CalendarPlus, Check, ChevronDown, Plus } from 'lucide-react'
import Card from '../components/Card'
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
        aria-label={t('leaves.employee')} aria-expanded={open} onClick={() => setOpen((prev) => !prev)}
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
            <div className="border-b border-line p-2">
              <SectionSearch autoFocus label={t('leaves.typeNameOrCode')} value={query} onChange={setQuery} />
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
                      {employee.code} · {departmentName(employee.department)}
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
  const { employees, leaves, settings, addLeave, updateLeave, deleteLeave } = useApp()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const [editId,edit]=useState(null)
  const [dialog, setDialog] = useState('')
  const [note, setNote] = useState('')
  const saving = useRef(false)
  const ar = locale === 'ar'
  const creditTitle = ar ? 'إضافة رصيد تعويضي' : 'Add compensatory leave'
  const close = () => { if (!busy) { setDialog(''); setError('') } }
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
  const others=editId?leaves.filter(l=>l.id!==editId):leaves
  const balance = selected ? computeBalance(selected, others, settings, year) : null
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
    if (busy || saving.current) return
    if (!from || !to || (!days && to >= from)) return setError(t('leaves.errDates'))
    if (to < from) return setError(t('leaves.errOrder'))

    saving.current = true
    setBusy(true)
    try {
      await (editId ? data=>updateLeave(editId,data) : addLeave)({
        employeeId: selected.id,
        employeeCode: selected.code,
        employeeName: selected.name,
        department: selected.department,
        type,
        from,
        to,
        days, note: note.trim(),
      })
      setFlash(
        editId?(ar?'تم تعديل الإجازة':'Leave updated'):t('leaves.flash', {
          days,
          unit: days === 1 ? t('day') : t('days'),
          name: selected.name,
          remaining: remainingAfter,
          over: remainingAfter < 0 ? t('leaves.over') : '',
        }),
      )
      setEmployeeId('')
      setDialog('')
    } catch {
      setError(t('leaves.errSave'))
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Modal open={dialog === 'credit'} title={creditTitle} onClose={close}>
        <CreditForm busy={busy} setBusy={setBusy} onCancel={close} onSaved={() => {
          setDialog('')
          setFlash(ar ? 'تمت إضافة الرصيد التعويضي' : 'Compensatory leave credited')
        }} />
      </Modal>
      <Modal open={dialog === 'leave'} title={editId?(ar?'تعديل الإجازة':'Edit leave'):t('leaves.addTitle')} subtitle={t('leaves.addSub')} onClose={close}>
        <form onSubmit={submit} className="space-y-4">
          <EmployeeSelect employees={employees} value={employeeId} onChange={setEmployeeId} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="label">{t('leaves.from')}</label>
              <DateField aria-label={t('leaves.from')}  value={from} onChange={(event) => setFrom(event.target.value)} className="input h-[42px]" />
            </div>
            <div className="min-w-0">
              <label className="label">{t('leaves.to')}</label>
              <DateField aria-label={t('leaves.to')}  value={to} onChange={(event) => setTo(event.target.value)} className="input h-[42px]" />
            </div>
            <div className="min-w-0">
              <label className="label">{t('leaves.leaveType')}</label>
              <LeaveTypePicker value={type} onChange={setType} />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-[12px] font-semibold text-ink-500">
              <span>
                {t('leaves.length')}{' '}
                <span className="text-ink-900">
                  {ar?quantity(days||0):days+' '+t(days===1?'day':'days')}
                </span>
              </span>
              {balance ? (
                <>
                  <span>
                    {t('leaves.currentBalance')} ({digits(year,locale)}){' '}
                    <span className="text-ink-900">
                      {digits(balance.remaining,locale)} {t('d')}
                    </span>
                  </span>
                  <span>
                    {t('leaves.afterLeave')}{' '}
                    <span className={remainingAfter < 0 ? 'text-danger' : 'text-success'}>
                      {digits(remainingAfter,locale)} {t('d')}
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-ink-400">{t('leaves.selectToSee')}</span>
              )}
              {type === 'official' ? <span className="text-success">{t('leaves.officialNotDeducted')}</span> : null}
            </div>

          </div>

          {selected && days > 0 && others.some(l => l.employeeId === selected.id && l.from <= to && l.to >= from) &&
            <p role="status" className="text-sm text-danger">{ar ? 'الفترة تتداخل مع إجازة مسجلة. راجع التواريخ قبل الحفظ.' : 'These dates overlap an existing leave. Check the dates before saving.'}</p>}
          <label className="block text-sm">{t('leaves.note')}
            <textarea className="input" value={note} maxLength={1000} onChange={e => setNote(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <MagneticAction starBorder type="submit" disabled={busy} className="btn-primary">
              {busy ? t('leaves.saving') : editId?(ar?'حفظ':'Save'):t('leaves.add')}
            </MagneticAction>
            <button type="button" className="btn-ghost" disabled={busy} onClick={close}>{t('settings.cancel')}</button>
          </div>
        </form>
      </Modal>
      {flash && <p role="status" className="text-success">{flash}</p>}
      {error && !dialog && <p role="alert" className="text-danger">{error}</p>}

      <Card padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 className="text-[15px] font-bold text-ink-900">{t('leaves.records')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">{t('leaves.recordsSub', { count: leaves.length })}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => {
              setError(''); setFlash(''); setDialog('credit')
            }}>{creditTitle}</button>
            <MagneticAction starBorder type="button" className="btn-primary" onClick={() => {
              edit(null); setEmployeeId(''); setType('annual'); setFrom(todayISO()); setTo(todayISO())
              setNote(''); setError(''); setFlash(''); setDialog('leave')
            }}><CalendarPlus size={16} />{t('leaves.addTitle')}</MagneticAction>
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
          <table className="responsive-log w-full min-w-[900px] text-start text-sm">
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
                  <td data-field={t('leaves.colEmployee')} className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={leave.employeeName} size={30} />
                      <div>
                        <p className="text-[13px] font-bold text-ink-900">{leave.employeeName}</p>
                        <p className="text-[11px] text-ink-400">{leave.employeeCode}</p>
                      </div>
                    </div>
                  </td>
                  <td data-field={t('leaves.colType')} className="px-5 py-3">
                    <LeaveBadge type={leave.type} />
                  </td>
                  <td data-field={t('leaves.colFrom')} className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.from, { locale })}</td>
                  <td data-field={t('leaves.colTo')} className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.to, { locale })}</td>
                  <td data-field={t('leaves.colDays')} className="px-5 py-3 text-[13px] font-semibold text-ink-900">{digits(leave.days,locale)}</td>
                  <td data-field={t('leaves.colBalanceAfter')} className="px-5 py-3">
                    {leave.type === 'official' ? (
                      <span className="text-[12px] font-semibold text-ink-400">{t('leaves.notDeducted')}</span>
                    ) : (
                      <span className={`chip ${leave.balanceAfter < 0 ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                        {digits(leave.balanceAfter,locale)} {t('d')} ({digits(leave.year,locale)})
                      </span>
                    )}
                  </td>
                  <td data-field={t('leaves.colNote')} className="px-5 py-3 text-[12px] text-ink-400">{leave.note || '—'}</td>
                  <td className="px-5 py-3 text-end">
                    <button className="btn-ghost" type="button" onClick={()=>{
                      edit(leave.id);setEmployeeId(leave.employeeId);setType(leave.type)
                      setFrom(leave.from);setTo(leave.to);setNote(leave.note||'')
                      setError('');setFlash('');setDialog('leave')
                    }}>{ar?'تعديل':'Edit'}</button>
                    <DeleteAction
                      title={t('leaves.deleteLeave')}
                      item={[leave.employeeName, formatDate(leave.from, { locale }), formatDate(leave.to, { locale })].join(' · ')}
                      onDelete={() => deleteLeave(leave.id).catch(() => setError(t('writeFailed')))}
                    />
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
      {settings.credits.length > 0 && <details className="card p-4">
        <summary className="cursor-pointer font-bold">{ar ? 'سجل الرصيد التعويضي' : 'Compensatory leave history'}</summary>
        {[...settings.credits].sort((a,b) => b.workDate.localeCompare(a.workDate)).map(c => (
          <div key={c.id} className="flex flex-wrap gap-3 border-b border-line py-3 text-sm">
            <strong>{employees.find(e => e.id === c.employeeId)?.name || c.employeeId}</strong>
            <bdi>{c.workDate}</bdi><span className="break-all">{c.reason}</span>
            <bdi dir="ltr">+{digits(c.days,locale)} · {digits(c.before,locale)} → {digits(c.after,locale)}</bdi>
          </div>
        ))}
      </details>}
    </div>
  )
}
