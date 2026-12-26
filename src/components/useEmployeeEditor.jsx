import { departmentName } from '../i18n/format'
import NumberField from '../components/NumberField'
import DateField from '../components/DateField'
import { useState, useEffect, useRef } from 'react'
import { Save, UserPlus } from 'lucide-react'
import MagneticAction from './MagneticAction'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { todayISO } from '../lib/date'
import { annualEntitlement, weeklyRestAllowance, validEntitlement, MAX_ENTITLEMENT } from '../lib/leaveRules'

function nextCode(employees) {
  const highest = employees.reduce((max, employee) => {
    const number = Number(String(employee.code).replace(/\D/g, ''))
    return Number.isFinite(number) ? Math.max(max, number) : max
  }, 0)
  return `EMP-${String(highest + 1).padStart(3, '0')}`
}

export default function useEmployeeEditor(onSaved, onCancel) {
  const { employees, departments, settings, addEmployee, updateEmployee } = useApp()
  const { t, locale } = useI18n()
  const weeklyRest = weeklyRestAllowance(settings)
  const [pending, setPending] = useState(false)
  const lock = useRef(false)
  const emptyForm = () => ({
    name: '', departmentId: departments[0]?.id || '', jobTitle: '', joinDate: todayISO(),
  })
  const [employeeForm, setEmployeeForm] = useState(emptyForm)
  const editing = Boolean(employeeForm.id)
  const defaults = {
    annualLeaveEntitlement: annualEntitlement({ joinDate: employeeForm.joinDate },undefined,settings),
    weeklyRestEntitlement: weeklyRest,
  }
  const allowanceKeys = Object.keys(defaults)
  const valueFor = (key) => employeeForm[key] ?? defaults[key]
  const validDays = allowanceKeys.every((key) => valueFor(key) !== '' && validEntitlement(Number(valueFor(key))))
  const total = allowanceKeys.reduce((sum, key) => sum + Number(valueFor(key)), 0)
  const startForm = (employee = emptyForm()) => {
    setEmployeeError('')
    setEmployeeFlash('')
    setEmployeeForm(employee)
    document.getElementById('employee-name')?.focus()
  }
  const [employeeError, setEmployeeError] = useState('')
  const [employeeFlash, setEmployeeFlash] = useState('')

  useEffect(() => {
    if (!editing && !employeeForm.departmentId && departments[0]) {
      setEmployeeForm((prev) => ({ ...prev, departmentId: departments[0].id }))
    }
  }, [departments, employeeForm.departmentId, editing])

  const submitEmployee = async () => {
    setEmployeeError('')
    setEmployeeFlash('')
    if (!employeeForm.name.trim()) return setEmployeeError(t('settings.enterName'))
    if (!validDays) return setEmployeeError(t('settings.invalidDays'))
    const department = departments.find((item) => item.id === employeeForm.departmentId)
    const fields = {
      name: employeeForm.name.trim(),
      departmentId: employeeForm.departmentId || '',
      department: department?.name || employeeForm.department || t('settings.unassigned'),
      jobTitle: employeeForm.jobTitle.trim() || t('settings.teamMember'),
      joinDate: employeeForm.joinDate,
    }
    // Unchanged defaults stay automatic as service years and company settings change.
    for (const key of allowanceKeys) {
      if (employeeForm[key] != null) fields[key] = Number(employeeForm[key])
      else if (employeeForm[key] === null && editing) fields[key] = null
    }
    if (editing) {
      await updateEmployee(employeeForm.id, fields)
      setEmployeeFlash(t('settings.updated'))
    } else {
      const code = (employeeForm.code ?? nextCode(employees)).trim()
      if (!code || employees.some(e => e.code.trim().toLowerCase() === code.toLowerCase())) {
        return setEmployeeError(locale === 'ar' ? 'اختر كودًا فريدًا للموظف' : 'Enter a unique employee code')
      }
      const created = await addEmployee({ ...fields, code, status: 'active' })
      const message = t('settings.added', { name: created.name, code: created.code })
      setEmployeeFlash(message)
      onSaved?.(message)
    }
    setEmployeeForm(emptyForm())
  }

  async function save() {
    if (lock.current) return
    lock.current = true
    setPending(true)
    try { await submitEmployee() }
    catch { setEmployeeError(t('writeFailed')) }
    finally { lock.current = false; setPending(false) }
  }
  const employeeEditor = (
    <form onSubmit={(event) => { event.preventDefault(); save() }} className="space-y-3">
      <label className="label">{locale === 'ar' ? 'كود الموظف' : 'Employee code'}
        <input className="input" required maxLength={64} readOnly={editing}
          value={employeeForm.code ?? nextCode(employees)}
          onChange={e => { setEmployeeError(''); setEmployeeForm({ ...employeeForm, code: e.target.value }) }} />
      </label>
      <div>
        <label className="label">{t('settings.fullName')}</label>
        <input id="employee-name" aria-label={t('settings.fullName')} maxLength={200} value={employeeForm.name} onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })} className="input" placeholder={t('settings.namePlaceholder')} />
      </div>

      <div>
        <label className="label">{t('settings.department')}</label>
        <select aria-label={t('settings.department')} value={employeeForm.departmentId} onChange={(event) => setEmployeeForm({ ...employeeForm, departmentId: event.target.value })} className="input">
          {editing && !departments.some((item) => item.id === employeeForm.departmentId) && (
            <option value={employeeForm.departmentId || ''}>{employeeForm.department || t('settings.unassigned')}</option>
          )}
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {departmentName(department.name)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">{t('settings.jobTitle')}</label>
        <input aria-label={t('settings.jobTitle')} maxLength={200} value={employeeForm.jobTitle} onChange={(event) => setEmployeeForm({ ...employeeForm, jobTitle: event.target.value })} className="input" placeholder={t('settings.jobPlaceholder')} />
      </div>
      <div>
        <label className="label">{t('settings.joinDate')}</label>
        <DateField aria-label={t('settings.joinDate')}  required min="1000-01-01" max="9999-12-31" value={employeeForm.joinDate} onChange={(event) => setEmployeeForm({ ...employeeForm, joinDate: event.target.value })} className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {allowanceKeys.map((key) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{t(`settings.${key}`)}</label>
            <NumberField id={key}  inputMode="numeric" required min={0} max={MAX_ENTITLEMENT}
              step={1} className="input" value={valueFor(key)}
              onChange={(event) => setEmployeeForm({ ...employeeForm, [key]: event.target.value })} />
            <button type="button" disabled={employeeForm[key] == null}
              className="mt-1 text-xs font-semibold text-accent disabled:text-ink-400"
              onClick={() => setEmployeeForm({ ...employeeForm, [key]: null })}>
              {t('settings.autoDays', { count: defaults[key] })}
            </button>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-canvas px-3 py-2 text-sm font-bold text-ink-900" aria-live="polite">
        {validDays ? t('settings.employeeTotal', { count: total }) : t('settings.invalidDays')}
      </div>
      <MagneticAction starBorder type="submit" disabled={pending || !validDays} className="btn-primary w-full">
        {editing ? <Save size={16} /> : <UserPlus size={16} />}
        {t(editing ? 'settings.saveEmployee' : 'settings.addEmployee')}
      </MagneticAction>
      {(editing || onCancel) && <button type="button" disabled={pending} className="btn-ghost w-full" onClick={onCancel || (() => startForm())}>
        {t('settings.cancel')}
      </button>}
      {employeeError ? <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">{employeeError}</p> : null}
      {employeeFlash ? <p className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">{employeeFlash}</p> : null}
    </form>
  )
  return { employeeEditor, startForm, editing, employeeForm, pending }
}
