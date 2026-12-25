import test from 'node:test'
import assert from 'node:assert/strict'
import { daysInclusive, daysInWindow, daysInYear, isoOf, monthGrid, parseDate } from '../src/lib/date.js'
import { annualEntitlement, computeBalance, debitsAnnual } from '../src/lib/leaveRules.js'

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
