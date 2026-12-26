import Card, { CardHeader } from './Card'
import { useI18n } from '../i18n/I18nContext'

// Observances only. Never feed provisional dates into leave deductions.
const holidays = [
  ['01-07', 'Coptic Christmas', 'عيد الميلاد المجيد'],
  ['01-25', 'Revolution and Police Day', 'ثورة يناير وعيد الشرطة'],
  ['03-09', 'Eid al-Fitr', 'عيد الفطر', true],
  ['04-25', 'Sinai Liberation Day', 'تحرير سيناء'],
  ['05-01', 'Labour Day', 'عيد العمال'],
  ['05-03', 'Sham El Nessim', 'شم النسيم'],
  ['05-15', 'Arafat Day', 'وقفة عرفات', true],
  ['05-16', 'Eid al-Adha', 'عيد الأضحى', true],
  ['06-06', 'Islamic New Year', 'رأس السنة الهجرية', true],
  ['06-30', 'June Revolution', 'ثورة يونيو'],
  ['07-23', 'July Revolution', 'ثورة يوليو'],
  ['08-14', 'Prophet’s Birthday', 'المولد النبوي', true],
  ['10-06', 'Armed Forces Day', 'عيد القوات المسلحة'],
]

export default function HolidayCalendar() {
  const { locale } = useI18n()
  const ar = locale === 'ar'
  const date = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
  return (
    <Card className="xl:col-span-2">
      <CardHeader title={ar ? 'العطلات الرسمية في مصر · ٢٠٢٧' : 'Egypt public holidays · 2027'}
        subtitle={ar ? 'تواريخ المناسبات فقط. * تقدير فلكي لأول يوم. الإجازات الفعلية بقرار رسمي.' : 'Observances only. * Estimated first day. Actual days off await official decisions.'} />
      <div className="max-h-80 overflow-auto" tabIndex={0}>
        <table className="w-full text-start text-xs">
          <thead className="sticky top-0 bg-surface"><tr>
            {(ar ? ['المناسبة','التاريخ','اليوم'] : ['Occasion','Date','Weekday']).map(h => <th key={h} className="py-2 text-start">{h}</th>)}
          </tr></thead>
          <tbody>{holidays.map(([md,en,arabic,estimate]) => {
            const day = new Date('2027-' + md + 'T12:00:00Z')
            return <tr key={md} className="border-t border-line">
              <td className="py-2 pe-2">{ar ? arabic : en}{estimate && ' *'}</td>
              <td className="whitespace-nowrap pe-2">{date.format(day)}</td><td>{weekday.format(day)}</td>
            </tr>
          })}</tbody>
        </table>
      </div>
      <a className="text-xs text-accent underline" href="https://www.nriag.sci.eg/wp-content/uploads/2026/11/arabic2026-Final-WEB.pdf#page=109" target="_blank" rel="noreferrer">{ar ? 'تقويم البحوث الفلكية' : 'NRIAG calendar'}</a>
    </Card>
  )
}
