import {digits} from '../i18n/format'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import Card, { CardHeader } from '../components/Card'
import Avatar from '../components/Avatar'
import LeaveBadge from '../components/LeaveBadge'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { LEAVE_TYPES } from '../lib/leaveRules'
import { leaveStyle } from '../lib/themeColors'
import { useTheme } from '../state/ThemeContext'
import { addMonths, formatDate, isoOf, monthGrid, monthLabel, startOfMonth, todayISO, weekdaysSatStart } from '../lib/date'

function leaveTypeLabel(t, value) {
  return value === 'official' ? t('leaveTypes.official') : t(`leaveTypes.${value}`)
}

export default function CalendarPage() {
  const { leaves, employees } = useApp()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()))
  const [selectedDay, setSelectedDay] = useState(todayISO())
  const today = todayISO()

  function moveMonth(delta) {
    const next = addMonths(cursor, delta)
    setCursor(next)
    setSelectedDay(isoOf(next))
  }

  const grid = useMemo(() => monthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor])

  const byDay = useMemo(() => {
    const map = new Map()
    const dates = grid.map(isoOf)
    for (const leave of leaves) {
      for (const iso of dates) {
        if (leave.from <= iso && leave.to >= iso) {
          if (!map.has(iso)) map.set(iso, [])
          map.get(iso).push(leave)
        }
      }
    }
    return map
  }, [leaves, grid])

  const monthLeaves = useMemo(() => {
    const start = isoOf(new Date(cursor.getFullYear(), cursor.getMonth(), 1))
    const end = isoOf(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0))
    return leaves.filter((leave) => leave.from <= end && leave.to >= start)
  }, [leaves, cursor])

  const selectedLeaves = byDay.get(selectedDay) || []
  const employeeName = (id) => employees.find((employee) => employee.id === id)?.name || t('calendar.employee')

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h3 className="text-[15px] font-bold text-ink-900">{digits(monthLabel(cursor.getFullYear(), cursor.getMonth(), locale),locale)}</h3>
              <p className="mt-0.5 text-xs text-ink-400">{t('calendar.recordsTouch', { count: monthLeaves.length })}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className="rounded-xl border border-line p-2 text-ink-500 transition hover:bg-canvas"
                aria-label={t('calendar.previousMonth')}
              >
                <ChevronLeft size={16} className="rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCursor(startOfMonth(new Date()))
                  setSelectedDay(today)
                }}
                className="rounded-xl border border-line px-3 py-2 text-[12px] font-semibold text-ink-700 transition hover:bg-canvas"
              >
                {t('calendar.today')}
              </button>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className="rounded-xl border border-line p-2 text-ink-500 transition hover:bg-canvas"
                aria-label={t('calendar.nextMonth')}
              >
                <ChevronRight size={16} className="rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-line bg-canvas/60">
            {weekdaysSatStart(locale).map((day) => (
              <div key={day} className="px-2 py-2 text-center text-[11px] font-bold text-ink-400 ltr:uppercase ltr:tracking-wide">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {grid.map((day) => {
              const iso = isoOf(day)
              const inMonth = day.getMonth() === cursor.getMonth()
              const dayLeaves = byDay.get(iso) || []
              const isToday = iso === today
              const isSelected = iso === selectedDay
              const isFriday = day.getDay() === 5
              return (
                <button
                  key={iso}
                  type="button"
                  aria-label={formatDate(iso, { locale })}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDay(iso)}
                  className={`min-h-[92px] border-b border-e border-line p-1.5 text-start align-top transition last:border-e-0 ${
                    !inMonth ? 'bg-canvas/40 text-ink-300' : isFriday ? 'bg-[#FBFBFE] hover:bg-canvas/70 dark:bg-[#12161F] dark:hover:bg-canvas' : 'bg-surface hover:bg-canvas/70'
                  } ${isSelected ? 'ring-2 ring-inset ring-brand-400' : ''}`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${
                      isToday ? 'bg-brand-600 text-white' : inMonth ? 'text-ink-700' : 'text-ink-300'
                    }`}
                  >
                    {digits(day.getDate(),locale)}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayLeaves.slice(0, 2).map((leave) => {
                      const meta = leaveStyle(leave.type, theme)
                      return (
                        <span
                          key={leave.id}
                          className="block truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ background: meta.soft, color: meta.color }}
                        >
                          {employeeName(leave.employeeId).split(' ')[0]}
                        </span>
                      )
                    })}
                    {dayLeaves.length > 2 ? (
                      <span className="block px-1 text-[10px] font-semibold text-ink-400">{t('calendar.more', { count: dayLeaves.length - 2 })}</span>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 px-5 py-3">
            {LEAVE_TYPES.map((type) => {
              const meta = leaveStyle(type.value, theme)
              return (
                <span key={type.value} className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                  {leaveTypeLabel(t, type.value)}
                </span>
              )
            })}
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-400">
              <span className="h-2 w-2 rounded-sm bg-[#EFF1F8] dark:bg-[#262C3A]" />
              {t('calendar.fridayRest')}
            </span>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title={t('calendar.dayDetails')} subtitle={formatDate(selectedDay, { weekday: 'long', locale })} />
            {selectedLeaves.length ? (
              <div className="space-y-2">
                {selectedLeaves.map((leave) => (
                  <div key={leave.id} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2.5">
                    <Avatar name={employeeName(leave.employeeId)} size={30} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-ink-900">{employeeName(leave.employeeId)}</p>
                      <p className="text-[11px] text-ink-400">
                        {formatDate(leave.from, { locale })} → {formatDate(leave.to, { locale })}
                      </p>
                    </div>
                    <LeaveBadge type={leave.type} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl bg-canvas px-4 py-8 text-center">
                <CalendarDays size={20} className="text-ink-300" />
                <p className="text-[12px] font-semibold text-ink-500">{t('calendar.nobody')}</p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title={t('calendar.thisMonth')} subtitle={t('calendar.recordsCount', { count: monthLeaves.length })} />
            <div className="space-y-2">
              {monthLeaves.slice(0, 6).map((leave) => (
                <div key={leave.id} className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-700">{employeeName(leave.employeeId)}</span>
                  <span className="text-[11px] text-ink-400">
                    {leave.from.slice(8)}–{leave.to.slice(8)}
                  </span>
                  <span className="h-2 w-2 rounded-full" style={{ background: leaveStyle(leave.type, theme).color }} />
                </div>
              ))}
              {monthLeaves.length === 0 ? <p className="text-[12px] text-ink-400">{t('calendar.noLeaveMonth')}</p> : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
