// Use a fresh local Firestore emulator on port 8791 with firestore.rules.
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase/app'
import { getFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteField, terminate } from 'firebase/firestore'

const projectId = 'demo-retac-entitlements'
const host = '127.0.0.1'
const port = 8791
const client = (uid) => {
  const db = getFirestore(initializeApp({ projectId }, uid))
  connectFirestoreEmulator(db, host, port, { mockUserToken: { sub: uid } })
  return db
}
const admin = client('test-admin')
const member = client('test-member')
const employee = { code: 'TEST', name: 'Test', departmentId: '', department: 'Demo', jobTitle: 'Test', joinDate: '2024-01-01', status: 'active' }
const denied = (operation) => assert.rejects(operation, { code: 'permission-denied' })
try {
  const seed = await fetch(`http://${host}:${port}/v1/projects/${projectId}/databases/(default)/documents/accessAdmins/test-admin`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { role: { stringValue: 'admin' } } }),
  })
  assert.ok(seed.ok)
  const ref = doc(admin, 'employees', 'demo')
  await setDoc(ref, employee)
  await setDoc(ref, { ...employee, annualLeaveEntitlement: 0, weeklyRestEntitlement: 366 })
  for (const key of ['annualLeaveEntitlement', 'weeklyRestEntitlement']) {
    await updateDoc(ref, { [key]: 25 })
    for (const value of [-1, 367, 1.5, '1', null]) await denied(updateDoc(ref, { [key]: value }))
    await updateDoc(ref, { [key]: deleteField() })
  }
  await denied(updateDoc(ref, { code: 'CHANGED' }))
  await denied(updateDoc(ref, { extra: 10 }))
  await denied(setDoc(doc(member, 'employees', 'other'), employee))
  await denied(setDoc(doc(member, 'accessAdmins', 'test-member'), { role: 'admin' }))
  await denied(setDoc(doc(admin, 'accessAdmins', 'other'), { role: 'admin' }))
  console.log('PASS: optional fields, bounds, resets, immutable employee code and access checks')
} finally {
  await Promise.all([terminate(admin), terminate(member)])
}
