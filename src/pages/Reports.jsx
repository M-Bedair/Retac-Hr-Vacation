import { digits, departmentName } from '../i18n/format'
import NumberField from '../components/NumberField'
import DateField from '../components/DateField'
import GlareCard from '../components/GlareCard'
import { useMemo, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import Avatar from '../components/Avatar'
import LeaveBadge from '../components/LeaveBadge'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { computeBalance, debitsAnnual } from '../lib/leaveRules'
import { daysInclusive, daysInWindow, formatDate, todayISO } from '../lib/date'

export default function Reports() {
  const { employees, leaves, settings } = useApp()
  const { t, locale } = useI18n()
  const today = todayISO()
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '')
  const ar = locale === 'ar'
  const [from, setFrom] = useState(today.slice(0,4) + '-01-01')
  const [to, setTo] = useState(today.slice(0,4) + '-12-31')
  const [year, setYear] = useState(today.slice(0,4))
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const first = Number(from.slice(0,4))
  const last = Number(to.slice(0,4))

  const employee = employees.find((item) => item.id === employeeId) || employees[0]
  const validRange = daysInclusive(from, to) > 0 && from.length === 10 && to.length === 10 && first >= 1000

  const matches = useMemo(() => {
    if (!employee || !validRange) return []
    return leaves
      .filter((leave) => leave.employeeId === employee.id && leave.from <= to && leave.to >= from)
      .sort((a, b) => (a.from < b.from ? -1 : 1))
      .map((leave) => ({ ...leave, daysInRange: daysInWindow(leave.from, leave.to, from, to) }))
  }, [employee, leaves, from, to, validRange])

  const totalDays = matches.filter((leave) => leave.type !== 'official').reduce((acc, leave) => acc + leave.daysInRange, 0)
  const officialDays = matches.filter((leave) => leave.type === 'official').reduce((acc, leave) => acc + leave.daysInRange, 0)
  const years = useMemo(() => employee && validRange
    ? Array.from({length: last-first+1}, (_, i) => computeBalance(employee, leaves, settings, first+i))
    : [], [employee, leaves, settings, first, last, validRange])
  const balance = years.at(-1)
  const annualLabels = ar
    ? ['السنة الكاملة','الأساسي','تعويضي','السنوي','الراحات','الإجمالي','المخصوم','المتبقي']
    : ['Full year','Base','Credit','Annual','Weekly rest','Total','Deducted','Remaining']
  const annualRows = years.map(b => [b.year,b.baseAnnual,b.credited,b.annualEntitlement,b.weeklyRest,b.yearlyTotal,b.deducted,b.remaining])
  const records = matches.map(l => [t('leaveTypes.'+l.type), formatDate(l.from < from ? from : l.from,{locale}), formatDate(l.to > to ? to : l.to,{locale}),
    l.daysInRange, debitsAnnual(l.type,settings) ? l.daysInRange : 0])
  const totals = [ar ? 'مجموع الفترة' : 'Period totals', '', '', totalDays + officialDays, records.reduce((sum,r) => sum + r[4],0)]

  async function download(format) {
    if (!balance || busy) return
    setBusy(true)
    setFailed(false)
    try {
      const { downloadReport } = await import('../lib/reportFiles')
      await downloadReport([[employee.name, employee.code], [formatDate(from,{locale}),formatDate(to,{locale})], annualLabels, ...annualRows,
        ar ? ['النوع','من','إلى','الأيام','المخصوم'] : ['Type','From','To','Days','Deducted'], ...records, totals], ar, format)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const everyone = useMemo(() => {
    if (!validRange) return []
    const totals = new Map()
    for (const leave of leaves) {
      if (leave.type === 'official') continue
      const days = daysInWindow(leave.from, leave.to, from, to)
      totals.set(leave.employeeId, (totals.get(leave.employeeId) || 0) + days)
    }
    return employees
      .map((employee) => ({ employee, days: totals.get(employee.id) || 0 }))
      .filter((row) => row.days > 0)
      .sort((a, b) => b.days - a.days)
  }, [employees, leaves, from, to, validRange])

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={t('reports.title')} subtitle={t('reports.subtitle')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">{t('reports.employee')}</label>
            <select aria-label={t('reports.employee')} value={employee?.id || ''} onChange={(event) => setEmployeeId(event.target.value)} className="input h-[42px]">
              {employees.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {item.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('reports.from')}</label>
            <DateField aria-label={t('reports.from')}  value={from} onChange={(event) => { setFrom(event.target.value); setYear('') }} className="input h-[42px]" />
          </div>
          <div>
            <label className="label">{t('reports.to')}</label>
            <DateField aria-label={t('reports.to')}  value={to} onChange={(event) => { setTo(event.target.value); setYear('') }} className="input h-[42px]" />
          </div>
          <label><span className="label">{ar ? 'السنة الكاملة' : 'Full year'}</span>
            <NumberField className="input h-[42px]"  min="1000" max="9999" value={year} onChange={e => {
                const y = e.target.value
                setYear(y)
                if (/^[1-9]\d{3}$/.test(y)) {
                  setFrom(y + '-01-01')
                  setTo(y + '-12-31')
                }
              }} />
          </label>
        </div>
        {balance && <>
          <div className="mt-4 overflow-x-auto" tabIndex={0}>
            <table className="w-full whitespace-nowrap text-center text-xs">
              <thead><tr>{annualLabels.map(h => <th className="p-2" key={h}>{h}</th>)}</tr></thead>
              <tbody>{annualRows.map(row => <tr key={row[0]}>{row.map((v,i) => <td className="p-2" key={i}>{digits(v,locale)}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-sm max-sm:w-full">{ar ? 'المخصوم خلال الفترة' : 'Period deductions'} · {digits(totals[4],locale)}</span>
            {['pdf','xlsx'].map(fmt => <button type="button" className="btn-primary" key={fmt} disabled={busy}
              onClick={() => download(fmt)}>{ar ? 'تحميل' : 'Download'} {fmt === 'pdf' ? 'PDF' : 'Excel'}</button>)}
            {failed && <span role="alert">{ar ? 'تعذر إنشاء التقرير' : 'Report generation failed'}</span>}
          </div>
        </>}
      </Card>

      {!validRange || !employee ? (
        <p role="status">{!employee ? t('leaves.errEmployee') : t('reports.pickPeriod')}</p>
      ) : <div
        className={`card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${
          matches.length ? 'border-[#C7EBD7] bg-[#F4FCF7] dark:border-[#1E4A36] dark:bg-[#0F2A20]' : 'border-line'
        }`}
      >
        <div className="flex items-start gap-3">
          {matches.length ? (
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-success" />
          ) : (
            <XCircle size={22} className="mt-0.5 shrink-0 text-ink-300" />
          )}
          <div>
            <p className="text-[15px] font-extrabold text-ink-900">
              {matches.length
                ? t('reports.hasLeave', { name: employee?.name, days: totalDays, unit: totalDays === 1 ? t('day') : t('days') })
                : t('reports.noLeave', { name: employee?.name })}
            </p>
            <p className="mt-1 text-[12px] text-ink-500">
              {matches.length
                ? t('reports.recordsBetween', {
                    count: matches.length,
                    plural: matches.length === 1 ? '' : 's',
                    from: formatDate(from, { locale }),
                    to: formatDate(to, { locale }),
                    official: officialDays
                      ? t('reports.officialPart', { count: officialDays, unit: officialDays === 1 ? t('day') : t('days') })
                      : '',
                  })
                : t('reports.checked', { name: employee?.name, from: formatDate(from, { locale }), to: formatDate(to, { locale }) })}
            </p>
          </div>
        </div>
        {balance ? (
          <GlareCard className="flex flex-wrap items-center gap-4 rounded-xl bg-surface px-4 py-3">
            <div>
              <p className="text-[10px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">{annualLabels[7]} · {last}</p>
              <p className={`text-[17px] font-extrabold ${balance.remaining < 0 ? 'text-danger' : 'text-ink-900'}`}>
                {digits(balance.remaining,locale)} {t('d')}
              </p>
            </div>
            <div className="h-8 w-px bg-line" />
            <div>
              <p className="text-[10px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">{t('reports.entitlement')}</p>
              <p className="text-[17px] font-extrabold text-ink-900">
                {digits(balance.yearlyTotal,locale)} {t('d')}
              </p>
            </div>
          </GlareCard>
        ) : null}
      </div>}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3" padded={false}>
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-[15px] font-bold text-ink-900">{t('reports.recordsTitle')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">
              {employee?.name} · {employee?.code}
            </p>
          </div>
          <div className="overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-[560px] text-start text-sm">
              <thead className="bg-canvas text-[11px] font-semibold text-ink-400 ltr:uppercase ltr:tracking-wide">
                <tr>
                  <th className="px-5 py-3 font-semibold">{t('reports.colType')}</th>
                  <th className="px-5 py-3 font-semibold">{t('reports.colFrom')}</th>
                  <th className="px-5 py-3 font-semibold">{t('reports.colTo')}</th>
                  <th className="px-5 py-3 font-semibold">{t('reports.colDaysInPeriod')}</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((leave) => (
                  <tr key={leave.id} className="border-t border-line">
                    <td className="px-5 py-3">
                      <LeaveBadge type={leave.type} />
                    </td>
                    <td className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.from < from ? from : leave.from, { locale })}</td>
                    <td className="px-5 py-3 text-[13px] text-ink-700">{formatDate(leave.to > to ? to : leave.to, { locale })}</td>
                    <td className="px-5 py-3 text-[13px] font-bold text-ink-900">{digits(leave.daysInRange,locale)}</td>
                  </tr>
                ))}
                {matches.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-ink-400">
                      {t('reports.noOverlap')}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="xl:col-span-2" padded={false}>
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-[15px] font-bold text-ink-900">{t('reports.everyone')}</h3>
            <p className="mt-0.5 text-xs text-ink-400">{t('reports.everyoneSub')}</p>
          </div>
          <div className="divide-y divide-line">
            {everyone.map(({ employee: item, days }) => (
              <div key={item.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={item.name} size={30} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink-900">{item.name}</p>
                  <p className="text-[11px] text-ink-400">{departmentName(item.department)}</p>
                </div>
                <span className="chip bg-brand-50 text-accent">
                  {digits(days,locale)} {t('d')}
                </span>
              </div>
            ))}
            {everyone.length === 0 ? <p className="px-5 py-8 text-center text-[12px] text-ink-400">{t('reports.noLeavePeriod')}</p> : null}
          </div>
        </Card>
      </div>

      <p className="px-1 text-[11px] text-ink-400">{t('reports.generated', { date: formatDate(today, { locale }) })}</p>
    </div>
  )
}
