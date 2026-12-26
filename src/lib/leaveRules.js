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

export const MAX_ENTITLEMENT = 366

export function validEntitlement(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_ENTITLEMENT
}

export function policyFor(settings, year) {
  return (settings?.policies||[]).filter(p=>Number(p.id)<=Number(year)).sort((a,b)=>Number(b.id)-Number(a.id))[0]
}

export function annualEntitlement(employee, refISO=todayISO(), settings) {
  if (validEntitlement(employee?.annualLeaveEntitlement)) return employee.annualLeaveEntitlement
  const policy=policyFor(settings,refISO.slice(0,4))
  return isSenior(employee, refISO) ? policy?.senior ?? ANNUAL_SENIOR_DAYS : policy?.annual ?? ANNUAL_BASE_DAYS
}

export function weeklyRestAllowance(settings = DEFAULT_SETTINGS, employee, year=todayISO().slice(0,4)) {
  if (validEntitlement(employee?.weeklyRestEntitlement)) return employee.weeklyRestEntitlement
  const rest = Number(policyFor(settings,year)?.weekly ?? settings.weeklyRestDays ?? WEEKLY_REST_DAYS)
  return validEntitlement(rest) ? rest : WEEKLY_REST_DAYS
}

export function compensation(employee, year, settings) {
  if (!employee?.id) return 0
  return (settings?.credits || []).reduce((sum, credit) =>
    credit.employeeId === employee.id && credit.year === String(year) && validEntitlement(credit.days)
      ? sum + credit.days : sum, 0)
}

export function yearlyTotal(employee, refISO = todayISO(), settings) {
  return annualEntitlement(employee, refISO, settings) + weeklyRestAllowance(settings, employee,refISO.slice(0,4)) + compensation(employee, refISO.slice(0, 4), settings)
}

export function debitsAnnual(type, settings = DEFAULT_SETTINGS) {
  return type === 'annual' || (type === 'casual' && !settings.casualOwnBucket)
}

// Full balance picture for one employee for one calendar year.
export function computeBalance(employee, leaves, settings = DEFAULT_SETTINGS, year = new Date().getFullYear()) {
  // Current year uses completed service today. Other years use the closing date.
  const ref = Number(year) === new Date().getFullYear() ? todayISO() : year + '-12-31'
  const baseAnnual = annualEntitlement(employee, ref, settings)
  const credited = compensation(employee, year, settings)
  const annual = baseAnnual + credited
  const total = annual + weeklyRestAllowance(settings, employee,year)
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
  const deducted = annualUsed + (casualCountsOnAnnual ? casualUsed : 0)
  const casualRemaining = casualAllowance - casualUsed

  return {
    year,
    baseAnnual, credited, annualEntitlement: annual,
    weeklyRest: total - annual,
    yearlyTotal: total,
    casualAllowance,
    casualOwnBucket: !!settings.casualOwnBucket,
    annualUsed,
    casualUsed,
    officialUsed,
    deducted,
    usedPercent: total ? Math.min(100, Math.round(100 * deducted / total)) : deducted ? 100 : 0,
    annualRemaining: annual - deducted,
    casualRemaining,
    remaining: total - deducted,
    usedTotal: annualUsed + casualUsed,
  }
}

export function summarizeBalances(rows) {
  return rows.reduce(
    (acc, { balance }) => ({
      used: acc.used + balance.deducted,
      remaining: acc.remaining + balance.remaining,
      entitlement: acc.entitlement + balance.yearlyTotal,
      annualUsed: acc.annualUsed + balance.annualUsed,
      casualUsed: acc.casualUsed + balance.casualUsed,
      officialUsed: acc.officialUsed + balance.officialUsed,
      negative: acc.negative + (balance.remaining < 0 ? 1 : 0),
    }),
    { used: 0, remaining: 0, entitlement: 0, annualUsed: 0, casualUsed: 0, officialUsed: 0, negative: 0 },
  )
}
