import { summarizeBalances } from '../lib/leaveRules'
import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarClock, UserCheck, Users, Wallet } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import StatCard from '../components/StatCard'
import { TrendChart } from '../components/Charts'
import { useI18n } from '../i18n/I18nContext'
import HolidayCalendar from '../components/HolidayCalendar'

import { daysInWindow, isoOf, monthShort, todayISO } from '../lib/date'
import useEmployeeBalances from '../state/useEmployeeBalances'

export default function Dashboard() {
  const { employees, leaves, year, rows, grouped, departments } = useEmployeeBalances()
  const { t, locale } = useI18n()

  const today = todayISO()

  const totals = summarizeBalances(rows)

  const onLeaveToday = employees.filter((employee) =>
    grouped.get(employee.id)?.some((leave) => leave.employeeId === employee.id && leave.type !== 'official' && leave.from <= today && leave.to >= today),
  ).length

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

  return (
    <div className="dashboard-cards flex flex-col gap-5">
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
        <HolidayCalendar />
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
