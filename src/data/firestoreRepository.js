import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { auth, db } from '../lib/firebase'
import { DEFAULT_SETTINGS } from '../lib/leaveRules'

const COLLECTIONS = ['employees', 'leaves', 'departments', 'roles']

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
    let ready = 0
    const push = () => {
      ready += 1
      this._state = { ...state }
      listener({ ...state, loading: ready < COLLECTIONS.length + 1 })
    }
    const unsubscribers = COLLECTIONS.map((name) =>
      onSnapshot(
        collection(db, name),
        (snapshot) => {
          state[name] = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
          push()
        },
        (error) => {
          console.error(`Firestore subscription failed for ${name}`, error)
          push()
        },
      ),
    )
    unsubscribers.push(
      onSnapshot(
        doc(db, 'settings', 'app'),
        (snapshot) => {
          state.settings = { ...DEFAULT_SETTINGS, ...(snapshot.data() || {}) }
          push()
        },
        () => push(),
      ),
    )
    return () => unsubscribers.forEach((unsub) => unsub())
  },

  async addEmployee(employee) {
    const ref = await addDoc(collection(db, 'employees'), employee)
    return { ...employee, id: ref.id }
  },

  async updateEmployee(id, patch) {
    await updateDoc(doc(db, 'employees', id), patch)
  },

  async deleteEmployee(id) {
    await deleteDoc(doc(db, 'employees', id))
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
        callback(user ? { uid: user.uid, email: user.email, displayName: user.displayName || user.email, role: 'Admin' } : null),
      )
    },
    async signIn(email, password) {
      const credential = await signInWithEmailAndPassword(auth, email, password)
      return { uid: credential.user.uid, email: credential.user.email, displayName: credential.user.email, role: 'Admin' }
    },
    async signOut() {
      await firebaseSignOut(auth)
    },
  },
}
