import {
  query, where, orderBy, limit,
  collection,

  deleteField,
  doc,
  onSnapshot,

  serverTimestamp,

} from 'firebase/firestore'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { auth, db } from '../lib/firebase'
import { DEFAULT_SETTINGS } from '../lib/leaveRules'

const COLLECTIONS = ['employees', 'leaves', 'departments', 'roles', 'credits','accounts','audit','policies']
import { auditedWrite } from './auditedWrite'
const write = (name,id,action,data) => auditedWrite(db,auth.currentUser.uid,id ? doc(db,name,id) : doc(collection(db,name)),action,data)
const empty = () => ({employees:[],leaves:[],roles:[],departments:[],settings:DEFAULT_SETTINGS})


// Firestore data layer. Same shape as the demo repository so the UI does not change.
export const firestoreRepository = {
  mode: 'firebase',

  getState() {
    return this._state || { employees: [], leaves: [], departments: [], roles: [], settings: DEFAULT_SETTINGS }
  },

  subscribe(listener) {
    let stop = () => {}
    const fail = () => {
      stop()
      listener({...empty(),failed:true})
    }
    const unsubscribe = onSnapshot(doc(db,'accounts',auth.currentUser.uid), snap => {
      stop()
      listener({...empty(),loading:true})
      if (!snap.exists()) {
        stop = this.subscribeAdmin(listener)
        return
      }
      const {employeeId,role} = snap.data()
      const view = {...empty(),restricted:true,role}
      const stops = [onSnapshot(doc(db,'employees',employeeId), employee => {
        if (!employee.exists()) return fail()
        view.employees = [{...employee.data(),id:employee.id}]
        listener({...view})
      },fail)]
      if (role === 'history') stops.push(onSnapshot(query(collection(db,'leaves'),where('employeeId','==',employeeId)), rows => {
        view.leaves = rows.docs.map(d=>({...d.data(),id:d.id}))
        if (view.employees.length) listener({...view})
      },fail))
      stop = () => stops.forEach(fn => fn())
    },fail)
    return () => { unsubscribe(); stop() }
  },

  subscribeAdmin(listener) {
    const state = {
      employees: [],
      leaves: [],
      departments: [],
      roles: [],
      settings: DEFAULT_SETTINGS,
    }
    const pending = new Set([...COLLECTIONS, 'settings'])
    let active = true
    const fail = () => {
      if (!active) return
      active = false
      this._state = null
      listener({ ...empty(), failed: true, loading: false })
    }
    const push = (name) => {
      if (!active) return
      pending.delete(name)
      this._state = { ...state }
      listener({ ...state, loading: pending.size > 0 })
    }
    const unsubscribers = COLLECTIONS.map((name) =>
      onSnapshot(
        name === 'audit' ? query(collection(db,name),orderBy('at','desc'),limit(100)) : collection(db, name),
        (snapshot) => {
          state[name] = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }))
          push(name)
        },
        fail,
      ),
    )
    unsubscribers.push(
      onSnapshot(
        doc(db, 'settings', 'app'),
        (snapshot) => {
          state.hasSettings = snapshot.exists()
          state.settings = { ...DEFAULT_SETTINGS, ...(snapshot.data() || {}) }
          push('settings')
        },
        fail,
      ),
    )
    return () => {
      active = false
      this._state = null
      unsubscribers.forEach((unsub) => unsub())
    }
  },

  addEmployee(data) { return write('employees',null,'create',data) },
  updateEmployee(id, patch) {
    const updates = { ...patch }
    for (const key of ['annualLeaveEntitlement','weeklyRestEntitlement']) {
      if (patch[key] === null) updates[key] = deleteField()
    }
    return write('employees',id,'update',updates)
  },
  deleteEmployee(id) { return write('employees',id,'delete') },
  addCredit(credit) {
    return write('credits',credit.employeeId+'_'+credit.workDate,'create',{
      ...credit, createdAt:serverTimestamp(), createdBy:auth.currentUser.uid,
    })
  },
  addLeave(data) { return write('leaves',null,'create',{...data,createdAt:new Date().toISOString()}) },
  updateLeave(id,data) { return write('leaves',id,'update',data) },
  deleteLeave(id) { return write('leaves',id,'delete') },
  addDepartment(data) { return write('departments',null,'create',data) },
  deleteDepartment(id) { return write('departments',id,'delete') },
  addRole(data) { return write('roles',null,'create',data) },
  deleteRole(id) { return write('roles',id,'delete') },
  updateSettings(data) { return write('settings','app',this._state.hasSettings ? 'update':'create',data) },
  savePolicy(year,data) {
    return write('policies',year,this._state.policies.some(p=>p.id===year)?'update':'create',data)
  },
  linkAccount(id,data) {
    return write('accounts',id,this._state.accounts.some(a=>a.id===id)?'update':'create',data)
  },
  revokeAccount(id) { return write('accounts',id,'delete') },

  async resetDemoData() {
    throw new Error('Reset is only available on the demo data set.')
  },

  auth: {
    currentUser() {
      return auth?.currentUser ?? null
    },
    onChange(callback) {
      if (!auth) {
        callback(null)
        return () => {}
      }
      return onAuthStateChanged(auth, (user) =>
        callback(user ? { uid: user.uid, email: user.email, displayName: user.displayName || user.email } : null),
      )
    },
    async signIn(email, password, remember = false) {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
      const credential = await signInWithEmailAndPassword(auth, email, password)
      return { uid: credential.user.uid, email: credential.user.email, displayName: credential.user.email }
    },
    async signOut() {
      await firebaseSignOut(auth)
    },
  },
}
