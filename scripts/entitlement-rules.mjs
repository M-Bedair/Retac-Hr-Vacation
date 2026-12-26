import { auditedWrite } from '../src/data/auditedWrite.js'
// Use a fresh local Firestore emulator on port 8791 with firestore.rules.
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase/app'
import { writeBatch, getFirestore, collection, getDocs, connectFirestoreEmulator, doc, serverTimestamp, deleteDoc, getDoc, setDoc, deleteField, terminate } from 'firebase/firestore'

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
  await auditedWrite(admin,'test-admin',ref,'create',employee)
  await auditedWrite(admin,'test-admin',ref,'update', { ...employee, annualLeaveEntitlement: 0, weeklyRestEntitlement: 366 })
  for (const key of ['annualLeaveEntitlement', 'weeklyRestEntitlement']) {
    await auditedWrite(admin,'test-admin',ref,'update', { [key]: 25 })
    for (const value of [-1, 367, 1.5, '1', null]) await denied(auditedWrite(admin,'test-admin',ref,'update', { [key]: value }))
    await auditedWrite(admin,'test-admin',ref,'update', { [key]: deleteField() })
  }
  await denied(auditedWrite(admin,'test-admin',ref,'update', { code: 'CHANGED' }))
  await denied(auditedWrite(admin,'test-admin',ref,'update', { extra: 10 }))
  await denied(setDoc(doc(member, 'employees', 'other'), employee))
  await denied(setDoc(doc(member, 'accessAdmins', 'test-member'), { role: 'admin' }))
  await denied(setDoc(doc(admin, 'accessAdmins', 'other'), { role: 'admin' }))
  const credit = { employeeId: 'demo', year: '2026', workDate: '2026-01-07', days: 1, reason: 'Holiday work',
    before: 73, after: 74, createdBy: 'test-admin', createdAt: serverTimestamp() }
  const target = doc(admin, 'credits', 'demo_2026-01-07')
  const other = doc(member, 'credits', 'demo_2026-01-07')
  for (const patch of [{ days: 0, after: 73 }, { days: -1, after: 72 }, { days: 1.5 }, { year: '2025' },
    { createdBy: 'other' }, { after: 76 }, { extra: true }, { reason: '' }, { createdAt: 'fake' }]) {
    await denied(auditedWrite(admin,'test-admin',target,'create', { ...credit, ...patch }))
  }
  await denied(setDoc(other, { ...credit, createdBy: 'test-member' }))
  await denied(auditedWrite(admin,'test-admin',doc(admin,'credits','another'),'create', credit))
  for (const workDate of ['2026-02-30','2023-11-11','9999-01-01']) {
    await denied(auditedWrite(admin,'test-admin',doc(admin,'credits','demo_' + workDate),'create', { ...credit, workDate, year: workDate.slice(0,4) }))
  }
  await auditedWrite(admin,'test-admin',target,'create', credit)
  assert.equal((await getDoc(target)).data().days, 1)
  await denied(getDoc(other))
  await denied(auditedWrite(admin,'test-admin',target,'create', credit))
  await denied(deleteDoc(target))
  console.log('PASS: credit creation, validation, admin access and immutability')
  const link=doc(admin,'accounts','test-member')
  const leave=doc(admin,'leaves','example')
  const policy=doc(admin,'policies','2030')
  const mutate=(ref,action,fields)=>auditedWrite(admin,'test-admin',ref,action,fields)
  const data={employeeId:'demo',employeeCode:'TEST',employeeName:'Test',department:'Demo',type:'annual',from:'2026-01-01',to:'2026-01-02',days:2,note:'test',createdAt:new Date().toISOString()}
  await mutate(leave,'create',data)
  await denied(setDoc(leave,data))
  await denied(deleteDoc(leave))
  await denied(auditedWrite(admin,'fake',leave,'update',{days:3}))
  const head=doc(admin,'auditHeads','leaves_example')
  const previous=(await getDocs(collection(admin,'audit'))).docs.find(d=>d.data().entity==='leaves')
  for(const patch of [{actor:'other'},{at:new Date(0)},{entity:'employees'},{action:'delete'},{target:'other'}]){
    const event=doc(collection(admin,'audit'))
    const batch=writeBatch(admin)
    batch.update(leave,{note:'attempt'})
    batch.set(event,{actor:'test-admin',at:serverTimestamp(),entity:'leaves',target:'example',action:'update',...patch})
    batch.set(head,{eventId:event.id})
    await denied(batch.commit())
    assert.equal((await getDoc(leave)).data().note,'test')
  }
  await denied(writeBatch(admin).update(leave,{note:'reuse'}).set(head,{eventId:previous.id}).commit())
  console.log('PASS spoofed actor, timestamp, entity, action, target, reused head rejected atomically')
  await denied(mutate(leave,'update',{createdAt:'changed'}))
  await mutate(leave,'update',{note:'changed'})
  await denied(mutate(policy,'create',{annual:-1,senior:30,weekly:52}))
  await denied(mutate(doc(admin,'policies','2001'),'create',{annual:21,senior:30,weekly:52}))
  await mutate(policy,'create',{annual:0,senior:30,weekly:0})
  const mine=doc(member,'employees','demo'),history=doc(member,'leaves','example')
  await denied(getDoc(mine))
  await denied(mutate(link,'create',{employeeId:'demo',role:'admin'}))
  await mutate(link,'create',{employeeId:'demo',role:'profile'})
  assert.equal((await getDoc(mine)).data().code,'TEST')
  await denied(getDoc(history))
  await denied(getDocs(collection(member,'employees')))
  await denied(getDoc(doc(member,'employees','other')))
  await denied(setDoc(doc(member,'accounts','test-member'),{role:'history',employeeId:'demo'}))
  await mutate(link,'update',{role:'history'})
  assert.equal((await getDoc(history)).data().note,'changed')
  await denied(getDocs(collection(member,'leaves')))
  await denied(getDocs(collection(member,'audit')))
  await denied(deleteDoc(history))
  for(const name of ['employees','accounts','credits','policies','auditHeads'])await denied(getDocs(collection(member,name)))
  await denied(auditedWrite(member,'test-member',mine,'update',{name:'fake'}))
  await denied(auditedWrite(member,'test-member',history,'update',{note:'fake'}))
  console.log('PASS history enumeration and writes denied')
  await mutate(link,'delete')
  await denied(getDoc(history))
  await denied(getDoc(mine))
  await mutate(link,'create',{employeeId:'demo',role:'history'})
  await mutate(ref,'delete')
  await denied(getDoc(history))
  await denied(getDoc(mine))
  await denied(mutate(ref,'create',{...employee,name:'Replacement'}))
  console.log('PASS orphan link cannot read history or profile and audited employee IDs cannot be recycled')
  await mutate(link,'delete')
  await denied(getDoc(history))
  await denied(getDoc(mine))
  await mutate(leave,'delete')
  const events=await getDocs(collection(admin,'audit'))
  assert.ok(events.docs.every(e=>e.data().actor==='test-admin' && e.data().at && !e.data().note))
  await denied(deleteDoc(events.docs[0].ref))
  await denied(setDoc(events.docs[0].ref,{actor:'test-admin'}))
  console.log('PASS',events.size,'events, roles, revocation, immutable audit, spoofing, policies, leave edit')
  console.log('PASS: optional fields, bounds, resets, immutable employee code and access checks')
} finally {
  await Promise.all([terminate(admin), terminate(member)])
}
