import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, CalendarClock, ChevronRight, Search, UserCheck, Users, Wallet } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import StatCard from '../components/StatCard'
import Avatar from '../components/Avatar'
import EmployeeModal from './EmployeeModal'
import { DonutChart, TrendChart } from '../components/Charts'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { computeBalance } from '../lib/leaveRules'
import { leaveStyle } from '../lib/themeColors'
import { useTheme } from '../state/ThemeContext'
import { daysInWindow, isoOf, monthShort, serviceYears, todayISO } from '../lib/date'

export default function Employees() {
  const { employees, leaves, settings } = useApp()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('all')

  const year = new Date().getFullYear()
  const today = todayISO()

  const grouped = useMemo(() => {
    const map = new Map()
    for (const leave of leaves) {
      if (!map.has(leave.employeeId)) map.set(leave.employeeId, [])
      map.get(leave.employeeId).push(leave)
    }
    return map
  }, [leaves])

  const rows = useMemo(
    () =>
      employees
        .map((employee) => ({ employee, balance: computeBalance(employee, grouped.get(employee.id) || [], settings, year) }))
        .sort((a, b) => a.employee.code.localeCompare(b.employee.code)),
    [employees, grouped, settings, year],
  )

  const departments = useMemo(() => Array.from(new Set(employees.map((e) => e.department))).sort(), [employees])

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

  const totals = rows.reduce(
    (acc, { balance }) => ({
      used: acc.used + balance.usedTotal,
      remaining: acc.remaining + balance.remaining,
      entitlement: acc.entitlement + balance.annualEntitlement,
      annualUsed: acc.annualUsed + balance.annualUsed,
      casualUsed: acc.casualUsed + balance.casualUsed,
      officialUsed: acc.officialUsed + balance.officialUsed,
      negative: acc.negative + (balance.remaining < 0 ? 1 : 0),
    }),
    { used: 0, remaining: 0, entitlement: 0, annualUsed: 0, casualUsed: 0, officialUsed: 0, negative: 0 },
  )

  const onLeaveToday = employees.filter((employee) =>
    grouped.get(employee.id)?.some((leave) => leave.employeeId === employee.id && leave.type !== 'official' && leave.from <= today && leave.to >= today),
  ).length

  const donutData = [
    { name: t('leaveTypes.annual'), value: totals.annualUsed, color: leaveStyle('annual', theme).color },
    { name: t('leaveTypes.casual'), value: totals.casualUsed, color: leaveStyle('casual', theme).color },
    { name: t('leaveTypes.official'), value: totals.officialUsed, color: leaveStyle('official', theme).color },
  ].filter((item) => item.value > 0)

  const trendData = useMemo(
    () =>
      Array.from({ length: 12 }, (_, month) => {
        const start = isoOf(new Date(year, month, 1))
        const end = isoOf(new Date(year, month + 1, 0))
        const days = leaves
          .filter((leave) => leave.type !== 'official')
          .reduce((acc, leave) => acc + daysInWindow(leave.from, leave.to, start, end), 0)
        return { month: monthShort(month, locale), days }
      }),
    [leaves, year, locale],
  )

  const selectedCode = searchParams.get('employee')
  const selected = employees.find((employee) => employee.code === selectedCode) || null

  const openEmployee = (code) => setSearchParams({ employee: code })
  const closeEmployee = () => setSearchParams({})

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label={t('employees.total')} value={employees.length} hint={t('employees.departmentsCount', { count: departments.length })} tone="flat" accent="brand" />
        <StatCard
          icon={CalendarClock}
          label={t('employees.daysDeducted', { year })}
          value={totals.used}
          hint={t('employees.officialExcluded', { count: totals.officialUsed })}
          tone="up"
          accent="violet"
        />
        <StatCard
          icon={Wallet}
          label={t('employees.balanceRemaining')}
          value={totals.remaining}
          hint={totals.negative ? t('employees.overBalance', { count: totals.negative }) : t('employees.allWithin')}
          tone={totals.negative ? 'down' : 'up'}
          accent={totals.negative ? 'red' : 'green'}
        />
        <StatCard icon={UserCheck} label={t('employees.onLeaveToday')} value={onLeaveToday} hint={t('employees.asOf', { date: formatHint(today, locale) })} tone="flat" accent="amber" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title={t('employees.usageByType')} subtitle={t('employees.usageByTypeSub', { year })} />
          <DonutChart
            data={donutData}
            total={totals.annualUsed + totals.casualUsed + totals.officialUsed}
            centerLabel={t('employees.daysRecorded')}
            daysLabel={t('days')}
            emptyLabel={t('charts.noData')}
          />
          <div className="mt-4 space-y-2">
            {donutData.length ? (
              donutData.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2">
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-ink-700">
                    <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                    {item.name}
                  </span>
                  <span className="text-[12px] font-bold text-ink-900">
                    {item.value} {t('d')}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-[12px] text-ink-400">{t('employees.noLeaveYear')}</p>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader
            title={t('employees.daysByMonth')}
            subtitle={t('employees.daysByMonthSub', { year })}
            action={<span className="chip bg-brand-50 text-accent">{t('employees.last12')}</span>}
          />
          <TrendChart data={trendData} daysLabel={t('days')} seriesLabel={t('charts.leaveDays')} />
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-ink-400">
            <span className="flex items-center gap-1.5">
              <ArrowUpRight size={13} className="text-success" /> {t('employees.peakMonth', { value: peakMonth(trendData, t) })}
            </span>
            <span className="flex items-center gap-1.5">
              <ArrowDownRight size={13} className="text-danger" /> {t('employees.officialExcludedChart')}
            </span>
          </div>
        </Card>
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-ink-900">{t('employees.tableTitle')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">{t('employees.tableSub')}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-300" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('employees.searchPlaceholder')}
                className="h-10 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-100 sm:w-[210px]"
              />
            </div>
            <select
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
                      {balance.usedTotal} {t('d')}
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

function peakMonth(data, t) {
  const top = data.reduce((best, item) => (item.days > best.days ? item : best), data[0] || { month: t('employees.peakEmpty'), days: 0 })
  return top.days ? t('employees.peakValue', { month: top.month, days: top.days }) : t('employees.peakEmpty')
}

function formatHint(iso, locale) {
  const tag = locale === 'ar' ? 'ar-EG' : 'en-GB'
  return new Date(`${iso}T00:00:00`).toLocaleDateString(tag, { day: '2-digit', month: 'short', year: 'numeric' })
}
