import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { dataMode, repository } from '../data'
import { DEFAULT_SETTINGS } from '../lib/leaveRules'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [data, setData] = useState({
    employees: [],
    leaves: [],
    departments: [],
    roles: [],
    settings: DEFAULT_SETTINGS,
    loading: true,
  })
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    if (!authReady) return

    // لو Firebase والمستخدم مش مسجل دخول، متبدأيش تحميل البيانات
    if (!user) {
      setData({
        employees: [],
        leaves: [],
        departments: [],
        roles: [],
        settings: DEFAULT_SETTINGS,
        loading: false,
      })

      return
    }

    const unsubscribe = repository.subscribe((next) => {
      setData({
        ...next,
        owner: user.uid,
        loading: Boolean(next.loading),
      })
    })

    return unsubscribe
  }, [authReady, user?.uid])

  useEffect(() => {
    const unsubscribe = repository.auth.onChange((next) => {
      setUser(next)
      setAuthReady(true)
    })
    return unsubscribe
  }, [])

  const signIn = useCallback(async (email, password, remember) => {
    const next = await repository.auth.signIn(email, password, remember)
    setUser(next)
    return next
  }, [])

  const signOut = useCallback(async () => {
    await repository.auth.signOut()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      mode: dataMode,
      loading: data.loading || Boolean(user && data.owner !== user.uid),
      failed: data.failed,
      authReady,
      user,
      employees: data.employees,
      leaves: data.leaves,
      departments: data.departments,
      roles: data.roles,
      settings: { ...DEFAULT_SETTINGS, ...data.settings, policies:data.policies||[], credits: data.credits || [] },
      accounts:data.accounts||[], audit:data.audit||[], restricted:data.restricted, role:data.role,
      updateLeave:repository.updateLeave.bind(repository),
      savePolicy:repository.savePolicy.bind(repository),
      linkAccount:repository.linkAccount.bind(repository),
      revokeAccount:repository.revokeAccount.bind(repository),
      addCredit: repository.addCredit.bind(repository),
      signIn,
      signOut,
      addEmployee: repository.addEmployee.bind(repository),
      updateEmployee: repository.updateEmployee.bind(repository),
      deleteEmployee: repository.deleteEmployee.bind(repository),
      addLeave: repository.addLeave.bind(repository),
      deleteLeave: repository.deleteLeave.bind(repository),
      addDepartment: repository.addDepartment.bind(repository),
      deleteDepartment: repository.deleteDepartment.bind(repository),
      addRole: repository.addRole.bind(repository),
      deleteRole: repository.deleteRole.bind(repository),
      updateSettings: repository.updateSettings.bind(repository),
      resetDemoData: repository.resetDemoData.bind(repository),
    }),
    [data, user, authReady, signIn, signOut],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
