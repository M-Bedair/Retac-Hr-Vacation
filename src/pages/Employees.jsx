import { digits, departmentName } from '../i18n/format'
import Modal from '../components/Modal'
import useEmployeeEditor from '../components/useEmployeeEditor'
import { SectionHeading, SectionSearch } from '../components/SectionHeading'
import MagneticAction from '../components/MagneticAction'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, UserPlus } from 'lucide-react'
import Card from '../components/Card'
import Avatar from '../components/Avatar'
import EmployeeModal from './EmployeeModal'
import { useI18n } from '../i18n/I18nContext'
import { serviceYears, todayISO } from '../lib/date'
import useEmployeeBalances from '../state/useEmployeeBalances'

const PAGE_SIZE = 6
const columns = [
  ['colEmployee', row => row.employee.name],
  ['colDepartment', row => row.employee.department],
  ['colService', row => serviceYears(row.employee.joinDate)],
  ['colAnnual', row => row.balance.annualEntitlement],
  ['colUsed', row => row.balance.deducted],
  ['colRemaining', row => row.balance.remaining],
  ['colTotalYear', row => row.balance.yearlyTotal],
]

export default function Employees() {
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState('')
  const closeEditor = () => { if (!pending) setCreating(false) }
  const { employeeEditor, startForm, pending } = useEmployeeEditor(message => {
    setCreated(message)
    setCreating(false)
  }, closeEditor)
  const { employees, leaves, settings, rows, departments, grouped } = useEmployeeBalances()
  const { t, locale } = useI18n()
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

  const [sort, setSort] = useState(null)
  const [page, setPage] = useState(0)
  const [checked, setChecked] = useState(new Set())
  const today = todayISO()

  useEffect(() => {
    const ids = new Set(employees.map(e => e.id))
    setChecked(prev => new Set([...prev].filter(id => ids.has(id))))
  }, [employees])

  if (sort) {
    const read = columns[sort.column][1]
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
    filtered.sort((a, b) => {
      const left = read(a)
      const right = read(b)
      const order = typeof left === 'number' ? left - right : collator.compare(left || '', right || '')
      return sort.desc ? -order : order
    })
  }

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const start = current * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)
  const ids = visible.map(row => row.employee.id)
  const selectedHere = ids.filter(id => checked.has(id)).length
  const pagerStart = Math.max(0, Math.min(current - 2, pages - 5))

  function toggle(keys, value) {
    setChecked(prev => {
      const next = new Set(prev)
      for (const id of keys) value ? next.add(id) : next.delete(id)
      return next
    })
  }

  const selectedCode = searchParams.get('employee')
  const selected = employees.find((employee) => employee.code === selectedCode) || null

  const openEmployee = (code) => setSearchParams({ employee: code })
  const closeEmployee = () => setSearchParams({})

  return (
    <div className="flex flex-col gap-5">
      {created && <p role="status" className="text-success">{created}</p>}
      <Modal open={creating} title={t('settings.addEmployee')} onClose={closeEditor}>{employeeEditor}</Modal>
      <Card padded={false}>
        <div className="px-5 pt-4">
          <SectionHeading title={<>{t('employees.tableTitle')} <span aria-live="polite" className="text-sm font-medium text-accent">
              {checked.size ? t('employees.selectedCount', { count: checked.size }) : '(' + digits(filtered.length,locale) + ')'}
            </span></>} subtitle={t('employees.tableSub')}>
            <div className="min-[561px]:min-w-[250px]">
              <SectionSearch label={t('employees.searchPlaceholder')} value={query} onChange={value => { setQuery(value); setPage(0) }} />
            </div>
            <select
              aria-label={t('employees.allDepartments')}
              value={department}
              onChange={event => { setDepartment(event.target.value); setPage(0) }}
              className="h-10 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink-700 outline-none focus:border-brand-300"
            >
              <option value="all">{t('employees.allDepartments')}</option>
              {departments.map((name) => (
                <option key={name} value={name}>
                  {departmentName(name)}
                </option>
              ))}
            </select>
            <MagneticAction starBorder type="button" onClick={() => { setCreated(''); startForm(); setCreating(true) }} className="btn-primary h-10">
              <UserPlus size={16} /> {t('settings.addEmployee')}
            </MagneticAction>
          </SectionHeading>
        </div>

        <div className="overflow-x-auto">
          <table className="responsive-log w-full min-w-[1040px] text-start text-sm">
            <thead className="bg-canvas text-[11px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">
              <tr>
                <th className="ps-4">
                  <input type="checkbox" aria-label={t('employees.selectPage')} disabled={!ids.length}
                    className="h-4 w-4 cursor-pointer accent-accent"
                    ref={node => { if (node) node.indeterminate = selectedHere > 0 && selectedHere < ids.length }}
                    checked={!!ids.length && selectedHere === ids.length} onChange={e => toggle(ids, e.target.checked)} />
                </th>
                {columns.map(([key], column) => {
                  const active = sort?.column === column
                  return (
                    <th key={key} scope="col" className="px-4 py-3 text-start text-ink-500"
                      aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : undefined}>
                      <button type="button" className="flex items-center gap-1 text-start hover:text-accent"
                        onClick={() => { setSort({ column, desc: active && !sort.desc }); setPage(0) }}>
                        {t('employees.' + key)}
                        <span aria-hidden="true">{active ? (sort.desc ? '↓' : '↑') : '↕'}</span>
                      </button>
                    </th>
                  )
                })}
                <th className="px-4 py-3 text-start">{t('employees.leaveStatus')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map(({ employee, balance }) => {
                const away = grouped.get(employee.id)?.some(l => l.type !== 'official' && l.from <= today && l.to >= today)
                const negative = balance.remaining < 0
                return (
                  <tr
                    key={employee.id}
                    tabIndex={0}
                    onKeyDown={(event) => { if (event.target === event.currentTarget && event.key === 'Enter') openEmployee(employee.code) }}
                    onClick={() => openEmployee(employee.code)}
                    className={`cursor-pointer border-t border-line transition-colors ${checked.has(employee.id) ? 'bg-brand-50' : 'hover:bg-canvas/70'}`}
                  >
                    <td className="ps-4" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" className="h-4 w-4 cursor-pointer accent-accent"
                        aria-label={t('employees.selectOne', { name: employee.name + ' ' + employee.code })}
                        checked={checked.has(employee.id)} onChange={e => toggle([employee.id], e.target.checked)} />
                    </td>
                    <td data-field={t('employees.colEmployee')} className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={employee.name} size={34} />
                        <div>
                          <p className="text-[13px] font-bold text-ink-900">{employee.name}</p>
                          <p className="text-[11px] text-ink-400">{employee.code}{employee.jobTitle && ' · ' + employee.jobTitle}</p>
                        </div>
                      </div>
                    </td>
                    <td data-field={t('employees.colDepartment')} className="px-5 py-3 text-[13px] text-ink-500">{departmentName(employee.department)}</td>
                    <td data-field={t('employees.colService')} className="px-5 py-3 text-[13px] text-ink-500">{t('employees.years', { count: serviceYears(employee.joinDate) })}</td>
                    <td data-field={t('employees.colAnnual')} className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {digits(balance.annualEntitlement,locale)} {t('d')}
                    </td>
                    <td data-field={t('employees.colUsed')} className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {digits(balance.deducted,locale)} {t('d')}
                    </td>
                    <td data-field={t('employees.colRemaining')} className="px-5 py-3">
                      <span className={`chip ${negative ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                        {digits(balance.remaining,locale)} {t('d')}
                      </span>
                    </td>
                    <td data-field={t('employees.colTotalYear')} className="px-5 py-3 text-[13px] font-semibold text-ink-700">
                      {digits(balance.yearlyTotal,locale)} {t('d')}
                    </td>
                    <td data-field={t('employees.leaveStatus')} className="px-4 py-3">
                      <span className={`chip whitespace-nowrap ${away ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {t(away ? 'employees.away' : 'employees.notAway')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-end">
                      <ChevronRight size={16} className="ms-auto text-ink-300 rtl:rotate-180" />
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-5 py-10 text-center text-sm text-ink-400">
                    {t('employees.noMatch')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-ink-700">
          <span aria-live="polite">{filtered.length > 0 && t('employees.range', { start: start + 1, end: start + visible.length, total: filtered.length })}</span>
          <div className="flex flex-wrap gap-1">
            <button type="button" aria-label={t('employees.previous')} disabled={!current}
              onClick={() => setPage(current - 1)} className="h-9 w-9 rounded-lg border border-line disabled:opacity-40 rtl:rotate-180">‹</button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => pagerStart + i).map(index => (
              <button key={index} type="button" aria-current={index === current ? 'page' : undefined}
                onClick={() => setPage(index)}
                className="h-9 min-w-9 rounded-lg border border-line px-2 aria-[current=page]:bg-brand-600 aria-[current=page]:text-white">
                {digits(index+1,locale)}
              </button>
            ))}
            <button type="button" aria-label={t('employees.next')} disabled={current + 1 >= pages}
              onClick={() => setPage(current + 1)} className="h-9 w-9 rounded-lg border border-line disabled:opacity-40 rtl:rotate-180">›</button>
          </div>
        </div>
      </Card>

      <EmployeeModal employee={selected} open={Boolean(selected)} onClose={closeEmployee} leaves={leaves} settings={settings} />
    </div>
  )
}
