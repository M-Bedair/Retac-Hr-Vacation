import { useMemo } from 'react'
import { useApp } from './AppContext'
import { computeBalance } from '../lib/leaveRules'

export default function useEmployeeBalances() {
  const { employees, leaves, settings } = useApp()
  const year = new Date().getFullYear()

  const grouped = useMemo(() => {
    const map = new Map()
    for (const leave of leaves) {
      if (!map.has(leave.employeeId)) map.set(leave.employeeId, [])
      map.get(leave.employeeId).push(leave)
    }
    return map
  }, [leaves])

  const rows = useMemo(
    () =>
      employees
        .map((employee) => ({ employee, balance: computeBalance(employee, grouped.get(employee.id) || [], settings, year) }))
        .sort((a, b) => a.employee.code.localeCompare(b.employee.code)),
    [employees, grouped, settings, year],
  )

  const departments = useMemo(() => Array.from(new Set(employees.map((e) => e.department))).sort(), [employees])

  return { employees, leaves, settings, year, rows, grouped, departments }
}
