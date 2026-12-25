import { useTheme } from '../state/ThemeContext'
import { SectionHeading } from '../components/SectionHeading'
import DeleteAction from '../components/DeleteAction'
import MagneticAction from '../components/MagneticAction'
import { useEffect, useState } from 'react'
import { Building2, Pencil, Check, Plus, RotateCcw, Save, ShieldCheck, UserPlus } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import Avatar from '../components/Avatar'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { ANNUAL_BASE_DAYS, ANNUAL_SENIOR_DAYS, DEFAULT_SETTINGS, SENIOR_YEARS, weeklyRestAllowance, annualEntitlement, validEntitlement, MAX_ENTITLEMENT } from '../lib/leaveRules'
import { formatDate, serviceYears, todayISO } from '../lib/date'

const PERMISSIONS = [
  { key: 'employees.view', labelKey: 'settings.permEmployeesView' },
  { key: 'employees.manage', labelKey: 'settings.permEmployeesManage' },
  { key: 'leaves.view', labelKey: 'settings.permLeavesView' },
  { key: 'leaves.create', labelKey: 'settings.permLeavesCreate' },
  { key: 'leaves.approve', labelKey: 'settings.permLeavesApprove' },
  { key: 'reports.view', labelKey: 'settings.permReportsView' },
  { key: 'settings.manage', labelKey: 'settings.permSettingsManage' },
]

const TABS = [
  { key: 'employees', labelKey: 'settings.tabEmployees' },
  { key: 'departments', labelKey: 'settings.tabDepartments' },
  { key: 'roles', labelKey: 'settings.tabRoles' },
  { key: 'rules', labelKey: 'settings.tabRules' },
]

function nextCode(employees) {
  const highest = employees.reduce((max, employee) => {
    const number = Number(String(employee.code).replace(/\D/g, ''))
    return Number.isFinite(number) ? Math.max(max, number) : max
  }, 0)
  return `EMP-${String(highest + 1).padStart(3, '0')}`
}

export default function Settings() {
  const { selection, toggleTheme } = useTheme()
  const {
    employees,
    leaves,
    departments,
    roles,
    settings,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addDepartment,
    deleteDepartment,
    addRole,
    deleteRole,
    updateSettings,
    resetDemoData,
    mode,
  } = useApp()
  const { t, locale } = useI18n()
  const weeklyRest = weeklyRestAllowance(settings)
  const [tab, setTab] = useState('employees')

  const emptyForm = () => ({
    name: '', departmentId: departments[0]?.id || '', jobTitle: '', joinDate: todayISO(),
  })
  const [employeeForm, setEmployeeForm] = useState(emptyForm)
  const editing = Boolean(employeeForm.id)
  const defaults = {
    annualLeaveEntitlement: annualEntitlement({ joinDate: employeeForm.joinDate }),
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

  const [departmentForm, setDepartmentForm] = useState({ name: '', manager: '' })
  const [roleForm, setRoleForm] = useState({ name: '', description: '', permissions: ['leaves.view'] })
  const [rules, setRules] = useState({ casualOwnBucket: settings.casualOwnBucket, casualAllowance: settings.casualAllowance })
  const [rulesFlash, setRulesFlash] = useState('')

  useEffect(() => {
    if (!editing && !employeeForm.departmentId && departments[0]) {
      setEmployeeForm((prev) => ({ ...prev, departmentId: departments[0].id }))
    }
  }, [departments, employeeForm.departmentId, editing])

  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const run = async (action) => {
    if (saving) return
    setSaving(true)
    setFailure('')
    setRulesFlash('')
    try {
      await action()
    } catch {
      setFailure(t('writeFailed'))
    } finally {
      setSaving(false)
    }
  }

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
      const created = await addEmployee({ ...fields, code: nextCode(employees), status: 'active' })
      setEmployeeFlash(t('settings.added', { name: created.name, code: created.code }))
    }
    setEmployeeForm(emptyForm())
  }

  const submitDepartment = async () => {
    if (!departmentForm.name.trim()) return
    await addDepartment({ name: departmentForm.name.trim(), manager: departmentForm.manager.trim() })
    setDepartmentForm({ name: '', manager: '' })
  }

  const submitRole = async () => {
    if (!roleForm.name.trim()) return
    await addRole({ name: roleForm.name.trim(), description: roleForm.description.trim(), permissions: roleForm.permissions })
    setRoleForm({ name: '', description: '', permissions: ['leaves.view'] })
  }

  const saveRules = async () => {
    const casualAllowance = Number(rules.casualAllowance)
    if (rules.casualAllowance === '' || !Number.isSafeInteger(casualAllowance) || casualAllowance < 0) {
      return setFailure(t('writeFailed'))
    }
    await updateSettings({ casualOwnBucket: rules.casualOwnBucket, casualAllowance })
    setRulesFlash(t('settings.rulesSaved'))
  }

  return (
    <div className="space-y-5">
      <label className="flex flex-wrap items-center gap-3 text-sm font-semibold">
        {t('nav.appearance')}
        <select className="rounded-lg border border-line bg-surface px-3 py-2" value={selection}
          onChange={event => toggleTheme(event.target.value)}>
          {['system', 'light', 'dark'].map(mode => <option key={mode} value={mode}>{t('nav.' + mode)}</option>)}
        </select>
      </label>
      {failure && <p role="alert" className="text-danger">{failure}</p>}
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
              tab === item.key ? 'bg-brand-600 text-white' : 'border border-line bg-surface text-ink-500 hover:text-ink-900'
            }`}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </div>

      {tab === 'employees' ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-5">
          <Card className="xl:col-span-2">
            <CardHeader title={t(editing ? 'settings.editEmployee' : 'settings.addEmployee')} subtitle={editing ? employeeForm.code : t('settings.addEmployeeSub')} />
            <form onSubmit={(event) => { event.preventDefault(); run(submitEmployee) }} className="space-y-3">
              <div>
                <label className="label">{t('settings.fullName')}</label>
                <input id="employee-name" aria-label={t('settings.fullName')} value={employeeForm.name} onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })} className="input" placeholder={t('settings.namePlaceholder')} />
              </div>

              <div>
                <label className="label">{t('settings.department')}</label>
                <select aria-label={t('settings.department')} value={employeeForm.departmentId} onChange={(event) => setEmployeeForm({ ...employeeForm, departmentId: event.target.value })} className="input">
                  {editing && !departments.some((item) => item.id === employeeForm.departmentId) && (
                    <option value={employeeForm.departmentId || ''}>{employeeForm.department || t('settings.unassigned')}</option>
                  )}
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t('settings.jobTitle')}</label>
                <input aria-label={t('settings.jobTitle')} value={employeeForm.jobTitle} onChange={(event) => setEmployeeForm({ ...employeeForm, jobTitle: event.target.value })} className="input" placeholder={t('settings.jobPlaceholder')} />
              </div>
              <div>
                <label className="label">{t('settings.joinDate')}</label>
                <input aria-label={t('settings.joinDate')} type="date" required min="1000-01-01" max="9999-12-31" value={employeeForm.joinDate} onChange={(event) => setEmployeeForm({ ...employeeForm, joinDate: event.target.value })} className="input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {allowanceKeys.map((key) => (
                  <div key={key}>
                    <label className="label" htmlFor={key}>{t(`settings.${key}`)}</label>
                    <input id={key} type="number" inputMode="numeric" required min={0} max={MAX_ENTITLEMENT}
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
              <MagneticAction starBorder type="submit" disabled={saving || !validDays} className="btn-primary w-full">
                {editing ? <Save size={16} /> : <UserPlus size={16} />}
                {t(editing ? 'settings.saveEmployee' : 'settings.addEmployee')}
              </MagneticAction>
              {editing && <button type="button" disabled={saving} className="btn-ghost w-full" onClick={() => startForm()}>
                {t('settings.cancel')}
              </button>}
              {employeeError ? <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">{employeeError}</p> : null}
              {employeeFlash ? <p className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">{employeeFlash}</p> : null}
            </form>
          </Card>

          <Card className="xl:col-span-3" padded={false}>
            <div className="border-b border-line px-5 py-4">
              <h3 className="text-[15px] font-bold text-ink-900">{t('nav.employees')}</h3>
              <p className="mt-0.5 text-xs text-ink-400">{t('settings.people', { count: employees.length })}</p>
            </div>
            <div className="max-h-[560px] overflow-y-auto">
              {employees.map((employee) => (
                <div key={employee.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-b-0">
                  <Avatar name={employee.name} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-ink-900">{employee.name}</p>
                    <p className="truncate text-[11px] text-ink-400">
                      {employee.code} · {employee.department} · {t('settings.yrsJoined', { years: serviceYears(employee.joinDate), date: formatDate(employee.joinDate, { locale }) })}
                    </p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => startForm(employee)}
                    className="rounded-lg p-2 text-accent hover:bg-canvas"
                    aria-label={t('settings.editEmployee') + ' ' + employee.name}>
                    <Pencil size={16} />
                  </button>
                  <DeleteAction
                    title={t('settings.removeEmployee')}
                    item={employee.name}
                    disabled={saving}
                    onDelete={() => run(() => deleteEmployee(employee.id))}
                    onBlocked={leaves.some(l => l.employeeId === employee.id) ? () => setFailure(t('linkedRecord')) : undefined}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'departments' ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-5">
          <Card className="xl:col-span-2">
            <form onSubmit={(event) => { event.preventDefault(); run(submitDepartment) }} className="space-y-3">
              <SectionHeading title={t('settings.addDepartment')} subtitle={t('settings.addDepartmentSub')}>
                <MagneticAction type="submit" disabled={saving} className="btn-primary">
                  <Building2 size={16} />
                  {t('settings.addDepartment')}
                </MagneticAction>
              </SectionHeading>
              <div>
                <label className="label">{t('settings.departmentName')}</label>
                <input aria-label={t('settings.departmentName')} value={departmentForm.name} onChange={(event) => setDepartmentForm({ ...departmentForm, name: event.target.value })} className="input" placeholder={t('settings.deptPlaceholder')} />
              </div>
              <div>
                <label className="label">{t('settings.managerOptional')}</label>
                <input aria-label={t('settings.managerOptional')} value={departmentForm.manager} onChange={(event) => setDepartmentForm({ ...departmentForm, manager: event.target.value })} className="input" placeholder={t('settings.managerPlaceholder')} />
              </div>

            </form>
          </Card>

          <Card className="xl:col-span-3" padded={false}>
            <div className="border-b border-line px-5 py-4">
              <h3 className="text-[15px] font-bold text-ink-900">{t('settings.tabDepartments')}</h3>
              <p className="mt-0.5 text-xs text-ink-400">{t('settings.departmentsCount', { count: departments.length })}</p>
            </div>
            {departments.map((department) => {
              const count = employees.filter((employee) => employee.departmentId === department.id || employee.department === department.name).length
              return (
                <div key={department.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-b-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-accent">
                    <Building2 size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-ink-900">{department.name}</p>
                    <p className="truncate text-[11px] text-ink-400">
                      {department.manager ? t('settings.manager', { name: department.manager }) : t('settings.noManager')} · {t('settings.employeesCount', { count })}
                    </p>
                  </div>
                  <DeleteAction
                    title={t('settings.removeDepartment')}
                    item={department.name}
                    disabled={saving}
                    onDelete={() => run(() => deleteDepartment(department.id))}
                    onBlocked={employees.some(e => e.departmentId === department.id) ? () => setFailure(t('linkedRecord')) : undefined}
                  />
                </div>
              )
            })}
          </Card>
        </div>
      ) : null}

      {tab === 'roles' ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-5">
          <Card className="xl:col-span-2">
            <CardHeader title={t('settings.addRole')} subtitle={t('settings.addRoleSub')} />
            <form onSubmit={(event) => { event.preventDefault(); run(submitRole) }} className="space-y-3">
              <div>
                <label className="label">{t('settings.roleName')}</label>
                <input aria-label={t('settings.roleName')} value={roleForm.name} onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })} className="input" placeholder={t('settings.rolePlaceholder')} />
              </div>
              <div>
                <label className="label">{t('settings.description')}</label>
                <input aria-label={t('settings.description')} value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} className="input" placeholder={t('settings.descriptionPlaceholder')} />
              </div>
              <div>
                <label className="label">{t('settings.permissions')}</label>
                <div className="space-y-1.5">
                  {PERMISSIONS.map((permission) => {
                    const checked = roleForm.permissions.includes(permission.key)
                    return (
                      <button
                        key={permission.key}
                        type="button"
                        onClick={() =>
                          setRoleForm({
                            ...roleForm,
                            permissions: checked
                              ? roleForm.permissions.filter((key) => key !== permission.key)
                              : [...roleForm.permissions, permission.key],
                          })
                        }
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-start text-[12px] font-semibold transition ${
                          checked ? 'border-brand-200 bg-brand-50 text-accent' : 'border-line bg-surface text-ink-500'
                        }`}
                      >
                        <span className={`flex h-4 w-4 items-center justify-center rounded ${checked ? 'bg-brand-600 text-white' : 'border border-line'}`}>
                          {checked ? <Check size={11} /> : null}
                        </span>
                        {t(permission.labelKey)}
                      </button>
                    )
                  })}
                </div>
              </div>
              <MagneticAction type="submit" disabled={saving} className="btn-primary w-full">
                <Plus size={16} />
                {t('settings.addRoleBtn')}
              </MagneticAction>
            </form>
          </Card>

          <Card className="xl:col-span-3" padded={false}>
            <div className="border-b border-line px-5 py-4">
              <h3 className="text-[15px] font-bold text-ink-900">{t('settings.tabRoles')}</h3>
              <p className="mt-0.5 text-xs text-ink-400">{t('settings.rolesCount', { count: roles.length })}</p>
            </div>
            <div className="divide-y divide-line">
              {roles.map((role) => (
                <div key={role.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-2 text-[13px] font-bold text-ink-900">
                        <ShieldCheck size={15} className="text-accent" />
                        {role.name}
                      </p>
                      {role.description ? <p className="mt-1 text-[11px] text-ink-400">{role.description}</p> : null}
                    </div>
                    <DeleteAction
                      title={t('settings.removeRole')}
                      item={role.name}
                      disabled={saving}
                      onDelete={() => run(() => deleteRole(role.id))}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(role.permissions || []).map((key) => (
                      <span key={key} className="chip bg-canvas text-ink-500">
                        {t(PERMISSIONS.find((permission) => permission.key === key)?.labelKey || key)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'rules' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader title={t('settings.leaveRules')} subtitle={t('settings.leaveRulesSub')} />
            <div className="space-y-2">
              {[
                [t('settings.ruleAnnualFirst'), t('settings.daysYear', { count: ANNUAL_BASE_DAYS })],
                [t('settings.ruleAnnualSenior'), t('settings.daysYear', { count: ANNUAL_SENIOR_DAYS })],
                [t('settings.ruleWeekly'), t('settings.weeklyRestValue', { count: weeklyRest })],
                [t('settings.ruleTotal'), t('settings.totalValue', { base: ANNUAL_BASE_DAYS + weeklyRest, senior: ANNUAL_SENIOR_DAYS + weeklyRest, years: SENIOR_YEARS })],
                [t('settings.ruleOfficial'), t('settings.officialNever')],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3">
                  <span className="text-[12px] font-semibold text-ink-500">{label}</span>
                  <span className="text-[12px] font-bold text-ink-900">{value}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={t('settings.casualLeave')} subtitle={t('settings.casualSub')} />
            <div className="space-y-3">
              <button
                type="button"
                role="switch"
                aria-checked={rules.casualOwnBucket}
                onClick={() => setRules({ ...rules, casualOwnBucket: !rules.casualOwnBucket })}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-start"
              >
                <span>
                  <span className="block text-[12px] font-bold text-ink-900">{t('settings.casualOwn')}</span>
                  <span className="mt-0.5 block text-[11px] text-ink-400">{t('settings.casualOwnHint')}</span>
                </span>
                <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${rules.casualOwnBucket ? 'bg-brand-600' : 'bg-[#DDE1EE] dark:bg-[#333A4C]'}`}>
                  <span className={`h-5 w-5 rounded-full bg-white transition ${rules.casualOwnBucket ? 'ltr:translate-x-5 rtl:-translate-x-5' : ''}`} />
                </span>
              </button>

              <div>
                <label className="label">{t('settings.casualAllowance')}</label>
                <input aria-label={t('settings.casualAllowance')}
                  type="number"
                  min="0"
                  value={rules.casualAllowance}
                  onChange={(event) => setRules({ ...rules, casualAllowance: event.target.value })}
                  className="input"
                  disabled={!rules.casualOwnBucket}
                />
              </div>

              <MagneticAction type="button" disabled={saving} onClick={() => run(saveRules)} className="btn-primary w-full">
                <Save size={16} />
                {t('settings.saveRules')}
              </MagneticAction>
              {rulesFlash ? <p className="rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">{rulesFlash}</p> : null}

              {mode === 'demo' ? (
                <button
                  type="button"
                  onClick={async () => {
                    await resetDemoData()
                    setRules({ casualOwnBucket: DEFAULT_SETTINGS.casualOwnBucket, casualAllowance: DEFAULT_SETTINGS.casualAllowance })
                    setRulesFlash(t('settings.demoRestored'))
                  }}
                  className="btn-ghost w-full"
                >
                  <RotateCcw size={15} />
                  {t('settings.resetDemo')}
                </button>
              ) : null}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
