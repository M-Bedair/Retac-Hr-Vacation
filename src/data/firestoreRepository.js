import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  updateDoc,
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

const COLLECTIONS = ['employees', 'leaves', 'departments', 'roles', 'credits']

// Firestore data layer. Same shape as the demo repository so the UI does not change.
export const firestoreRepository = {
  mode: 'firebase',

  getState() {
    return this._state || { employees: [], leaves: [], departments: [], roles: [], settings: DEFAULT_SETTINGS }
  },

  subscribe(listener) {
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
      listener({ ...state, failed: true, loading: false })
    }
    const push = (name) => {
      if (!active) return
      pending.delete(name)
      this._state = { ...state }
      listener({ ...state, loading: pending.size > 0 })
    }
    const unsubscribers = COLLECTIONS.map((name) =>
      onSnapshot(
        collection(db, name),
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

  async addEmployee(employee) {
    const ref = await addDoc(collection(db, 'employees'), employee)
    return { ...employee, id: ref.id }
  },

  async updateEmployee(id, patch) {
    const updates = { ...patch }
    for (const key of ['annualLeaveEntitlement', 'weeklyRestEntitlement']) {
      if (patch[key] === null) updates[key] = deleteField()
    }
    await updateDoc(doc(db, 'employees', id), updates)
  },

  async deleteEmployee(id) {
    await deleteDoc(doc(db, 'employees', id))
  },

  async addCredit(credit) {
    // Create-only rules prevent a concurrent second award for this employee and date.
    const id = credit.employeeId + '_' + credit.workDate
    await setDoc(doc(db, 'credits', id), {
      ...credit, createdAt: serverTimestamp(), createdBy: auth.currentUser.uid,
    })
  },

  async addLeave(leave) {
    const ref = await addDoc(collection(db, 'leaves'), { ...leave, createdAt: new Date().toISOString() })
    return { ...leave, id: ref.id }
  },

  async deleteLeave(id) {
    await deleteDoc(doc(db, 'leaves', id))
  },

  async addDepartment(department) {
    const ref = await addDoc(collection(db, 'departments'), department)
    return { ...department, id: ref.id }
  },

  async deleteDepartment(id) {
    await deleteDoc(doc(db, 'departments', id))
  },

  async addRole(role) {
    const ref = await addDoc(collection(db, 'roles'), role)
    return { ...role, id: ref.id }
  },

  async deleteRole(id) {
    await deleteDoc(doc(db, 'roles', id))
  },

  async updateSettings(patch) {
    await setDoc(doc(db, 'settings', 'app'), patch, { merge: true })
  },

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
