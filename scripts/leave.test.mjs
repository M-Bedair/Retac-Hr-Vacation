import test from 'node:test'
import assert from 'node:assert/strict'
import { daysInclusive, daysInWindow, daysInYear, isoOf, monthGrid, parseDate } from '../src/lib/date.js'
import { annualEntitlement, computeBalance, debitsAnnual, summarizeBalances, validEntitlement } from '../src/lib/leaveRules.js'

const employee = { id: 'a', joinDate: '2015-09-02' }
const leave = { employeeId: 'a', type: 'annual', from: '2023-12-30', to: '2024-01-03' }

test('inclusive days across calendar and daylight saving boundaries', () => {
  assert.equal(daysInclusive('2024-02-28', '2024-03-01'), 3)
  assert.equal(daysInclusive('2024-04-25', '2024-04-27'), 3)
  assert.equal(daysInclusive('2024-03-10', '2024-03-10'), 1)
})
test('reject malformed, impossible and reversed dates', () => {
  for (const date of [null, {}, '', '2023-02-29', '2024-13-01', '2024-1-1']) {
    assert.equal(parseDate(date), null)
    assert.equal(daysInYear(date, leave.to, 2024), 0)
  }
  assert.equal(daysInclusive(leave.to, leave.from), 0)
})
test('clip annual and report windows', () => {
  assert.equal(daysInYear(leave.from, leave.to, 2023), 2)
  assert.equal(daysInYear(leave.from, leave.to, 2024), 3)
  assert.equal(daysInWindow(leave.from, leave.to, '2024-01-03', '2024-01-10'), 1)
})
test('six Saturday-first weeks including leap day', () => {
  const grid = monthGrid(2024, 1)
  assert.equal(grid.length, 42)
  assert.equal(grid[0].getDay(), 6)
  assert.ok(grid.map(isoOf).includes('2024-02-29'))
})
test('ten completed years', () => {
  assert.equal(annualEntitlement(employee, '2025-09-01'), 21)
  assert.equal(annualEntitlement(employee, '2025-09-02'), 30)
})
for (const casualOwnBucket of [false, true]) {
  test('annual debit with separate casual allowance = ' + casualOwnBucket, () => {
    const settings = { casualOwnBucket, casualAllowance: 7 }
    const records = [leave, { ...leave, employeeId: 'b' }, { ...leave, type: 'casual' }, { ...leave, type: 'official' }]
    const result = computeBalance(employee, records, settings, 2024)
    assert.equal(result.annualEntitlement, 21)
    assert.equal(result.officialUsed, 3)
    assert.equal(result.casualRemaining, 4)
    assert.equal(result.annualRemaining, casualOwnBucket ? 18 : 15)
    assert.equal(debitsAnnual('casual', settings), !casualOwnBucket)
    assert.equal(debitsAnnual('official', settings), false)
  })
}

const twenty = { ...leave, from: '2024-01-01', to: '2024-01-20' }
test('combined yearly balance includes rest while annual-only stays separate', () => {
  const b = computeBalance(employee, [twenty], {}, 2024)
  assert.equal(b.yearlyTotal, 73)
  assert.equal(b.annualRemaining, 1)
  assert.equal(b.remaining, 53)
  assert.equal(b.usedPercent, 27)
  assert.equal(b.deducted, 20)
})
test('custom and automatic fields are independent, including zero', () => {
  const settings = { weeklyRestDays: 48 }
  const annual = { ...employee, annualLeaveEntitlement: 0 }
  const rest = { ...employee, weeklyRestEntitlement: 0 }
  assert.equal(computeBalance(annual, [], settings, 2024).yearlyTotal, 48)
  assert.equal(computeBalance(rest, [], settings, 2024).yearlyTotal, 21)
  const zero = { ...annual, ...rest }
  assert.equal(computeBalance(zero, [], settings, 2024).usedPercent, 0)
  const over = computeBalance(zero, [twenty], settings, 2024)
  assert.equal(over.remaining, -20)
  assert.equal(over.usedPercent, 100)
  for (const v of [-1, 367, null, '', '2', 1.5]) assert.equal(validEntitlement(v), false)
  assert.ok(validEntitlement(366))
})
test('separate casual leave and official days never reduce combined balance', () => {
  const records = [twenty, { ...leave, type: 'casual' }, { ...leave, type: 'official' }]
  const separate = computeBalance(employee, records, { casualOwnBucket: true }, 2024)
  assert.equal(separate.remaining, 53)
  assert.equal(separate.casualRemaining, 4)
  assert.equal(separate.deducted, 20)
  assert.equal(computeBalance(employee, records, {}, 2024).remaining, 50)
})
test('dashboard totals count combined deficits and preserve recorded leave types', () => {
  const balances = [
    computeBalance(employee, [twenty], {}, 2024),
    computeBalance({ ...employee, id: 'b', joinDate: '2000-01-01' }, [], {}, 2024),
    computeBalance({ ...employee, annualLeaveEntitlement: 2, weeklyRestEntitlement: 1 }, [twenty], {}, 2024),
  ]
  const totals = summarizeBalances(balances.map(balance => ({ balance })))
  assert.equal(totals.entitlement, 73 + 82 + 3)
  assert.equal(totals.used, 40)
  assert.equal(totals.remaining, 53 + 82 - 17)
  assert.equal(totals.negative, 1)
})
test('cross-year leave splits by calendar year with automatic or custom totals', () => {
  const crossing = { ...leave, from: '2024-12-30', to: '2025-01-03' }
  assert.equal(computeBalance(employee, [crossing], {}, 2024).remaining, 71)
  assert.equal(computeBalance(employee, [crossing], {}, 2025).remaining, 79)
  const custom = { ...employee, annualLeaveEntitlement: 25, weeklyRestEntitlement: 40 }
  assert.equal(computeBalance(custom, [crossing], {}, 2025).remaining, 62)
})

test('compensation adds to annual only, isolated by employee and year', () => {
  const staff = { ...employee, annualLeaveEntitlement: 21, weeklyRestEntitlement: 52 }
  const rows = [{ ...leave, from: '2024-01-01', to: '2024-01-20' }]
  const credit = { year: '2024', employeeId: staff.id, days: 1 }
  const settings = { credits: [credit, { ...credit, employeeId: 'b' }, { ...credit, days: -1 }] }
  assert.equal(computeBalance(staff, rows, {}, 2024).remaining, 53)
  const b = computeBalance(staff, rows, settings, 2024)
  assert.deepEqual([b.baseAnnual,b.credited,b.annualEntitlement,b.weeklyRest,b.yearlyTotal,b.remaining], [21,1,22,52,74,54])
  assert.equal(computeBalance(staff, rows, settings, 2025).remaining, 73)
})
