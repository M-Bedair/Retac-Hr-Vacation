import { buildSeed } from './seed'
import { DEFAULT_SETTINGS } from '../lib/leaveRules'

const DATA_KEY = 'metrixa-hr:data:v1'
const SESSION_KEY = 'metrixa-hr:session:v1'


const uid = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function load() {
  try {
    const raw = window.localStorage.getItem(DATA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.employees)) {
        return { ...buildSeed(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } }
      }
    }
  } catch (error) {
    // Corrupt or unavailable storage: fall back to the seed.
  }
  return buildSeed()
}

let state = load()
const listeners = new Set()

function persist() {
  try {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(state))
  } catch (error) {
    // Storage can be full or blocked; the app keeps working in memory.
  }
}

function commit(next) {
  state = next
  persist()
  listeners.forEach((listener) => listener(state))
}

function readSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY) || window.localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (error) {
    return null
  }
}

export const localRepository = {
  mode: 'demo',

  getState() {
    return state
  },

  subscribe(listener) {
    listeners.add(listener)
    listener(state)
    return () => listeners.delete(listener)
  },

  async addEmployee(employee) {
    const record = { ...employee, id: uid('emp') }
    commit({ ...state, employees: [...state.employees, record] })
    return record
  },

  async updateEmployee(id, patch) {
    commit({
      ...state,
      employees: state.employees.map((e) => {
        if (e.id !== id) return e
        const updated = { ...e, ...patch }
        for (const key of ['annualLeaveEntitlement', 'weeklyRestEntitlement']) {
          if (patch[key] === null) delete updated[key]
        }
        return updated
      }),
    })
  },

  async deleteEmployee(id) {
    commit({
      ...state,
      employees: state.employees.filter((e) => e.id !== id),
      leaves: state.leaves.filter((l) => l.employeeId !== id),
    })
  },

  async addCredit(credit) {
    const id = credit.employeeId + '_' + credit.workDate
    const credits = state.credits || []
    if (credits.some(entry => entry.id === id)) throw Error('Duplicate')
    commit({ ...state, credits: [...credits, { ...credit, id, createdBy: readSession().uid, createdAt: new Date().toISOString() }] })
  },

  async updateLeave(id,data) { commit({...state,leaves:state.leaves.map(l=>l.id===id?{...l,...data}:l)}) },
  async savePolicy(id,data) { commit({...state,policies:[...(state.policies||[]).filter(p=>p.id!==id),{id,...data}]}) },
  async linkAccount(id,data) { commit({...state,accounts:[...(state.accounts||[]).filter(a=>a.id!==id),{id,...data}]}) },
  async revokeAccount(id) { commit({...state,accounts:state.accounts.filter(a=>a.id!==id)}) },
  async addLeave(leave) {
    const record = { ...leave, id: uid('lv'), createdAt: new Date().toISOString() }
    commit({ ...state, leaves: [...state.leaves, record] })
    return record
  },

  async deleteLeave(id) {
    commit({ ...state, leaves: state.leaves.filter((l) => l.id !== id) })
  },

  async addDepartment(department) {
    const record = { ...department, id: uid('dep') }
    commit({ ...state, departments: [...state.departments, record] })
    return record
  },

  async deleteDepartment(id) {
    commit({ ...state, departments: state.departments.filter((d) => d.id !== id) })
  },

  async addRole(role) {
    const record = { ...role, id: uid('role') }
    commit({ ...state, roles: [...state.roles, record] })
    return record
  },

  async deleteRole(id) {
    commit({ ...state, roles: state.roles.filter((r) => r.id !== id) })
  },

  async updateSettings(patch) {
    commit({ ...state, settings: { ...state.settings, ...patch } })
  },

  async resetDemoData() {
    commit(buildSeed())
  },

  auth: {
    currentUser() {
      return readSession()
    },
    onChange(callback) {
      const handler = () => callback(readSession())
      window.addEventListener('metrixa-auth', handler)
      callback(readSession())
      return () => window.removeEventListener('metrixa-auth', handler)
    },
    async signIn(email, password, remember = false) {
      if (!email || !email.includes('@')) throw new Error('Enter a valid email address.')
      if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.')
      const session = {
        uid: 'demo-admin',
        email,
        displayName: email.split('@')[0],
        role: 'Admin',
      }
      const storage = remember ? window.localStorage : window.sessionStorage
      const other = remember ? window.sessionStorage : window.localStorage
      other.removeItem(SESSION_KEY)
      storage.setItem(SESSION_KEY, JSON.stringify(session))
      window.dispatchEvent(new Event('metrixa-auth'))
      return session
    },
    async signOut() {
      window.localStorage.removeItem(SESSION_KEY)
      window.sessionStorage.removeItem(SESSION_KEY)
      window.dispatchEvent(new Event('metrixa-auth'))
    },
  },
}
