import { daysInYear, serviceYears, todayISO } from './date.js'

export const SENIOR_YEARS = 10
export const ANNUAL_BASE_DAYS = 21
export const ANNUAL_SENIOR_DAYS = 30
export const WEEKLY_REST_DAYS = 52

// Leave types as she described them: annual, casual, official holidays.
export const LEAVE_TYPES = [
  {
    value: 'annual',
    label: 'Annual',
    short: 'Annual',
    deducts: true,
    color: '#4F46E5',
    soft: '#EEF0FF',
    help: '21 days a year, 30 after ten years of service.',
  },
  {
    value: 'casual',
    label: 'Casual',
    short: 'Casual',
    deducts: true,
    color: '#F59E0B',
    soft: '#FEF4E6',
    help: 'Short-notice leave. Counted against the yearly balance in version 1.',
  },
  {
    value: 'official',
    label: 'Official holiday',
    short: 'Official',
    deducts: false,
    color: '#22C55E',
    soft: '#E9F9F0',
    help: 'Public holidays. Never deducted from any balance.',
  },
]

export const leaveTypeMeta = (value) => LEAVE_TYPES.find((t) => t.value === value) || LEAVE_TYPES[0]

export const DEFAULT_SETTINGS = {
  companyName: 'Metrixa',
  casualOwnBucket: false,
  casualAllowance: 7,
  weeklyRestDays: WEEKLY_REST_DAYS,
}

export function isSenior(employee, refISO) {
  return serviceYears(employee?.joinDate, refISO) >= SENIOR_YEARS
}

export function annualEntitlement(employee, refISO) {
  return isSenior(employee, refISO) ? ANNUAL_SENIOR_DAYS : ANNUAL_BASE_DAYS
}

export function yearlyTotal(employee, refISO) {
  return annualEntitlement(employee, refISO) + WEEKLY_REST_DAYS
}

export function debitsAnnual(type, settings = DEFAULT_SETTINGS) {
  return type === 'annual' || (type === 'casual' && !settings.casualOwnBucket)
}

// Full balance picture for one employee for one calendar year.
export function computeBalance(employee, leaves, settings = DEFAULT_SETTINGS, year = new Date().getFullYear()) {
  // Current year uses completed service today. Other years use the closing date.
  const ref = Number(year) === new Date().getFullYear() ? todayISO() : year + '-12-31'
  const annual = annualEntitlement(employee, ref)
  const weeklyRest = settings.weeklyRestDays ?? WEEKLY_REST_DAYS
  const casualAllowance = settings.casualAllowance ?? 7
  const mine = leaves.filter((l) => l.employeeId === employee.id)

  let annualUsed = 0
  let casualUsed = 0
  let officialUsed = 0
  for (const leave of mine) {
    const days = daysInYear(leave.from, leave.to, year)
    if (!days) continue
    if (leave.type === 'annual') annualUsed += days
    else if (leave.type === 'casual') casualUsed += days
    else if (leave.type === 'official') officialUsed += days
  }

  const casualCountsOnAnnual = debitsAnnual('casual', settings)
  const annualRemaining = annual - annualUsed - (casualCountsOnAnnual ? casualUsed : 0)
  const casualRemaining = casualAllowance - casualUsed

  return {
    year,
    annualEntitlement: annual,
    weeklyRest,
    yearlyTotal: annual + weeklyRest,
    casualAllowance,
    casualOwnBucket: !!settings.casualOwnBucket,
    annualUsed,
    casualUsed,
    officialUsed,
    annualDebited: annual - annualRemaining,
    annualRemaining,
    casualRemaining,
    remaining: annualRemaining,
    usedTotal: annualUsed + casualUsed,
  }
}
