import MagneticAction from '../components/MagneticAction'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search, UserPlus } from 'lucide-react'
import Card from '../components/Card'
import Avatar from '../components/Avatar'
import EmployeeModal from './EmployeeModal'
import { useI18n } from '../i18n/I18nContext'
import { serviceYears } from '../lib/date'
import useEmployeeBalances from '../state/useEmployeeBalances'

export default function Employees() {
  const { employees, leaves, settings, rows, departments } = useEmployeeBalances()
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('all')

  const filtered = rows.filter(({ employee }) => {
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      employee.name.toLowerCase().includes(q) ||
      employee.code.toLowerCase().includes(q) ||
      (employee.jobTitle || '').toLowerCase().includes(q)
    const matchesDepartment = department === 'all' || employee.department === department
    return matchesQuery && matchesDepartment
  })

  const selectedCode = searchParams.get('employee')
  const selected = employees.find((employee) => employee.code === selectedCode) || null

  const openEmployee = (code) => setSearchParams({ employee: code })
  const closeEmployee = () => setSearchParams({})

  return (
    <div className="flex flex-col gap-5">
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-ink-900">{t('employees.tableTitle')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">{t('employees.tableSub')}</p>
          </div>
          <div className="flex flex-col flex-wrap gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-300" />
              <input
                aria-label={t('employees.searchPlaceholder')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('employees.searchPlaceholder')}
                className="h-10 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-100 sm:w-[210px]"
              />
            </div>
            <select
              aria-label={t('employees.allDepartments')}
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="h-10 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink-700 outline-none focus:border-brand-300"
            >
              <option value="all">{t('employees.allDepartments')}</option>
              {departments.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <MagneticAction starBorder as={Link} to="/settings" className="btn-primary h-10">
              <UserPlus size={16} /> {t('settings.addEmployee')}
            </MagneticAction>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-start text-sm">
            <thead className="bg-canvas text-[11px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">
              <tr>
                <th className="px-5 py-3 font-semibold">{t('employees.colEmployee')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colDepartment')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colService')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colAnnual')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colUsed')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colRemaining')}</th>
                <th className="px-5 py-3 font-semibold">{t('employees.colTotalYear')}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ employee, balance }) => {
                const negative = balance.remaining < 0
                return (
                  <tr
                    key={employee.id}
                    tabIndex={0}
                    onKeyDown={(event) => { if (event.key === 'Enter') openEmployee(employee.code) }}
                    onClick={() => openEmployee(employee.code)}
                    className="cursor-pointer border-t border-line transition hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={employee.name} size={34} />
                        <div>
                          <p className="text-[13px] font-bold text-ink-900">{employee.name}</p>
                          <p className="text-[11px] text-ink-400">{employee.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[13px] text-ink-500">{employee.department}</td>
                    <td className="px-5 py-3 text-[13px] text-ink-500">{t('employees.years', { count: serviceYears(employee.joinDate) })}</td>
                    <td className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {balance.annualEntitlement} {t('d')}
                    </td>
                    <td className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {balance.deducted} {t('d')}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`chip ${negative ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                        {balance.remaining} {t('d')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {balance.yearlyTotal} {t('d')}
                    </td>
                    <td className="px-5 py-3 text-end">
                      <ChevronRight size={16} className="ms-auto text-ink-300 rtl:rotate-180" />
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-ink-400">
                    {t('employees.noMatch')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      <EmployeeModal employee={selected} open={Boolean(selected)} onClose={closeEmployee} leaves={leaves} settings={settings} />
    </div>
  )
}
