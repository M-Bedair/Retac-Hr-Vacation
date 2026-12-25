const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
}
export const MONTHS_SHORT = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
}
const WEEKDAYS = {
  en: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  ar: ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'],
}

export const WEEKDAYS_SAT_START = WEEKDAYS.en

export function weekdaysSatStart(locale = 'en') {
  return WEEKDAYS[locale] || WEEKDAYS.en
}

const pad = (n) => String(n).padStart(2, '0')

export function isoOf(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return isoOf(date) === iso ? date : null
}

export function todayISO() {
  return isoOf(new Date())
}

export function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addMonths(date, n) {
  return new Date(date.getFullYear(), date.getMonth() + n, 1)
}

export function daysInclusive(fromISO, toISO) {
  if (!fromISO || !toISO) return 0
  const a = parseDate(fromISO)
  const b = parseDate(toISO)
  if (!a || !b || b < a) return 0
  return Math.round((b - a) / 86400000) + 1
}

export function formatDate(iso, opts = {}) {
  const d = parseDate(iso)
  if (!d) return ''
  const { locale = 'en', ...rest } = opts
  const tag = locale === 'ar' ? 'ar-EG' : 'en-GB'
  return d.toLocaleDateString(tag, { day: '2-digit', month: 'short', year: 'numeric', ...rest })
}

export function formatShort(iso, locale = 'en') {
  const d = parseDate(iso)
  if (!d) return ''
  const months = MONTHS_SHORT[locale] || MONTHS_SHORT.en
  return `${pad(d.getDate())} ${months[d.getMonth()]}`
}

export function monthLabel(year, month, locale = 'en') {
  const months = MONTHS[locale] || MONTHS.en
  return `${months[month]} ${year}`
}

export function monthShort(month, locale = 'en') {
  const months = MONTHS_SHORT[locale] || MONTHS_SHORT.en
  return months[month]
}

// Grid of 6 weeks starting on Saturday (Egyptian work week), covering the given month.
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 1) % 7 // Sat = 0, Sun = 1, ... Fri = 6
  const start = new Date(year, month, 1 - offset)
  const days = []
  for (let i = 0; i < 42; i += 1) {
    days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }
  return days
}

export function rangesOverlap(aFrom, aTo, bFrom, bTo) {
  return aFrom <= bTo && bFrom <= aTo
}

// Days of a leave that fall inside a given calendar year (0 when it does not overlap).
export function daysInYear(fromISO, toISO, year) {
  if (!parseDate(fromISO) || !parseDate(toISO)) return 0
  const yearStart = `${year}-01-01`
  const yearEnd = `${year}-12-31`
  const from = fromISO > yearStart ? fromISO : yearStart
  const to = toISO < yearEnd ? toISO : yearEnd
  if (from > to) return 0
  return daysInclusive(from, to)
}

// Days of a leave that fall inside an arbitrary [startISO, endISO] window.
export function daysInWindow(fromISO, toISO, startISO, endISO) {
  if (!parseDate(fromISO) || !parseDate(toISO) || !parseDate(startISO) || !parseDate(endISO)) return 0
  const from = fromISO > startISO ? fromISO : startISO
  const to = toISO < endISO ? toISO : endISO
  if (from > to) return 0
  return daysInclusive(from, to)
}

export function serviceYears(joinISO, refISO = todayISO()) {
  const join = parseDate(joinISO)
  const ref = parseDate(refISO)
  if (!join || !ref) return 0
  let years = ref.getFullYear() - join.getFullYear()
  const beforeAnniversary =
    ref.getMonth() < join.getMonth() ||
    (ref.getMonth() === join.getMonth() && ref.getDate() < join.getDate())
  if (beforeAnniversary) years -= 1
  return Math.max(0, years)
}

export function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}
