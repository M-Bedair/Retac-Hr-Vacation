import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarClock, UserCheck, Users, Wallet } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import StatCard from '../components/StatCard'
import { DonutChart, TrendChart } from '../components/Charts'
import { useI18n } from '../i18n/I18nContext'
import { leaveStyle } from '../lib/themeColors'
import { useTheme } from '../state/ThemeContext'
import { daysInWindow, isoOf, monthShort, todayISO } from '../lib/date'
import useEmployeeBalances from '../state/useEmployeeBalances'

export default function Dashboard() {
  const { employees, leaves, year, rows, grouped, departments } = useEmployeeBalances()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const today = todayISO()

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
