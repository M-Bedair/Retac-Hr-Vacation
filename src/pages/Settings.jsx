import { departmentName } from '../i18n/format'
import NumberField from '../components/NumberField'
import {Accounts,Audit,Policy} from "../components/AdminPanels"
import useEmployeeEditor from '../components/useEmployeeEditor'
import { useTheme } from '../state/ThemeContext'
import { SectionHeading } from '../components/SectionHeading'
import DeleteAction from '../components/DeleteAction'
import MagneticAction from '../components/MagneticAction'
import { useState } from 'react'
import { Building2, Pencil, Check, Plus, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import Avatar from '../components/Avatar'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { ANNUAL_BASE_DAYS, ANNUAL_SENIOR_DAYS, DEFAULT_SETTINGS, SENIOR_YEARS, weeklyRestAllowance } from '../lib/leaveRules'
import { formatDate, serviceYears } from '../lib/date'

const TABS = [
  { key: 'employees', labelKey: 'settings.tabEmployees' },
  { key: 'departments', labelKey: 'settings.tabDepartments' },
  { key: 'roles', labelKey: 'settings.tabRoles' },
  { key:'audit', labelKey:'settings.audit' },
  { key: 'rules', labelKey: 'settings.tabRules' },
]

export default function Settings() {
  const { selection, toggleTheme } = useTheme()
  const {
    employees,
    leaves,
    departments,
    accounts,
    settings,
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

  const { employeeEditor, startForm, editing, employeeForm, pending } = useEmployeeEditor()
  const [departmentForm, setDepartmentForm] = useState({ name: '', manager: '' })
  const [rules, setRules] = useState({ casualOwnBucket: settings.casualOwnBucket, casualAllowance: settings.casualAllowance })
  const [rulesFlash, setRulesFlash] = useState('')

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

  const submitDepartment = async () => {
    if (!departmentForm.name.trim()) return
    await addDepartment({ name: departmentForm.name.trim(), manager: departmentForm.manager.trim() })
    setDepartmentForm({ name: '', manager: '' })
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
            {employeeEditor}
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
                      {employee.code} · {departmentName(employee.department)} · {t('settings.yrsJoined', { years: serviceYears(employee.joinDate), date: formatDate(employee.joinDate, { locale }) })}
                    </p>
                  </div>
                  <button type="button" disabled={saving || pending} onClick={() => startForm(employee)}
                    className="rounded-lg p-2 text-accent hover:bg-canvas"
                    aria-label={t('settings.editEmployee') + ' ' + employee.name}>
                    <Pencil size={16} />
                  </button>
                  <DeleteAction
                    title={t('settings.removeEmployee')}
                    item={employee.name}
                    disabled={saving}
                    onDelete={() => run(() => deleteEmployee(employee.id))}
                    onBlocked={accounts.some(a=>a.employeeId===employee.id) || leaves.some(l => l.employeeId === employee.id) || settings.credits.some(c => c.employeeId === employee.id) ? () => setFailure(t('linkedRecord')) : undefined}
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
                    <p className="truncate text-[13px] font-bold text-ink-900">{departmentName(department.name)}</p>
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

      {tab === 'roles' && <Accounts run={run} saving={saving}/>}
      {tab === 'audit' && <Audit/>}
      {tab === 'rules' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Policy saving={saving} run={run}/>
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
