import { useRef, useState } from 'react'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { computeBalance } from '../lib/leaveRules'
import { parseDate, todayISO } from '../lib/date'

export default function CreditForm({ onSaved, onCancel, busy, setBusy }) {
  const { employees, leaves, settings, addCredit } = useApp()
  const { t, locale } = useI18n()
  const ar = locale === 'ar'
  const [employeeId, choose] = useState('')
  const [workDate, setDate] = useState(todayISO())
  const [year, setYear] = useState(workDate.slice(0, 4))
  const [amount, setAmount] = useState('1')
  const [reason, setReason] = useState(ar ? 'العمل في عطلة رسمية' : 'Worked on a public holiday')
  const [error, setError] = useState('')
  const lock = useRef(false)
  const employee = employees.find(e => e.id === employeeId)
  const days = Number(amount)
  const duplicate = settings.credits.some(c => c.employeeId === employeeId && c.workDate === workDate)
  const valid = employee && !duplicate && parseDate(workDate) && workDate >= employee.joinDate &&
    workDate <= todayISO() && year === workDate.slice(0, 4) && Number.isInteger(days) && days > 0 && days <= 366 && reason.trim()
  const before = valid ? computeBalance(employee, leaves, settings, Number(year)).remaining : null

  async function save(event) {
    event.preventDefault()
    if (!valid || lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      await addCredit({ employeeId, workDate, year, days, reason: reason.trim(), before, after: before + days })
      onSaved()
    } catch {
      setError(t('writeFailed'))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <label className="block">{t('leaves.employee')}
        <select required className="input" value={employeeId} onChange={e => choose(e.target.value)}>
          <option value="">{t('leaves.selectEmployee')}</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}
        </select>
      </label>
      <label className="block">{ar ? 'تاريخ العمل في العطلة' : 'Holiday worked'}
        <input className="input" type="date" required min={employee?.joinDate} max={todayISO()} value={workDate}
          onChange={e => { setDate(e.target.value); setYear(e.target.value.slice(0, 4)) }} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>{ar ? 'سنة العمل' : 'Work year'}
          <input className="input" type="number" value={year} readOnly />
        </label>
        <label>{t('days')}
          <input className="input" required type="number" min="1" max="366" value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
      </div>
      <label className="block">{ar ? 'السبب' : 'Reason'}
        <input className="input" required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
      </label>
      {duplicate && <p role="alert">{ar ? 'تم التعويض عن هذا اليوم بالفعل' : 'This work date has already been credited.'}</p>}
      {valid && <p role="status">{t('employeeModal.remaining')} <bdi dir="ltr">{before} → {before + days}</bdi></p>}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={busy || !valid}>{ar ? 'حفظ' : 'Save'}</button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={onCancel}>{t('settings.cancel')}</button>
      </div>
    </form>
  )
}
