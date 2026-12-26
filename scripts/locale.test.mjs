import test from 'node:test'
import assert from 'node:assert/strict'
import {quantity,latin,departmentName} from '../src/i18n/format.js'
import {formatDate} from '../src/lib/date.js'
import {computeBalance} from '../src/lib/leaveRules.js'
test('Arabic counts and department label',()=>{
 assert.deepEqual([0,1,2,3,10,11,21,100,-3,1.5].map(n=>quantity(n)),['٠ يوم','يوم واحد','يومان','٣ أيام','١٠ أيام','١١ يومًا','٢١ يومًا','١٠٠ يوم','-٣ أيام','١.٥ يوم'])
 assert.equal(departmentName('اللإدارة الماليه'),'الإدارة المالية')
})
test('day first and Arabic digits',()=>{
 assert.equal(latin(formatDate('2026-12-26',{locale:'ar'})),'26/12/2026')
 assert.equal(formatDate('2026-02-29'),'')
})
test('effective policy years preserve overrides',()=>{
 const e={id:'a',joinDate:'2025-01-01'},s={policies:[{id:'2027',annual:23,weekly:53,senior:30}]}
 assert.equal(computeBalance(e,[],s,2026).yearlyTotal,73)
 assert.equal(computeBalance(e,[],s,2028).yearlyTotal,76)
 assert.equal(computeBalance({...e,annualLeaveEntitlement:0,weeklyRestEntitlement:0},[],s,2028).yearlyTotal,0)
})
