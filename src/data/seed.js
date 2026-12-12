import { daysInclusive } from '../lib/date'
import { DEFAULT_SETTINGS } from '../lib/leaveRules'

export const seedDepartments = [
  { id: 'dep-eng', name: 'Engineering', manager: 'Nour Hassan' },
  { id: 'dep-sales', name: 'Sales', manager: 'Mariam Fouad' },
  { id: 'dep-fin', name: 'Finance', manager: 'Salma Fathy' },
  { id: 'dep-ops', name: 'Operations', manager: 'Omar El-Sayed' },
  { id: 'dep-people', name: 'People & Culture', manager: 'Aya Ibrahim' },
]

export const seedEmployees = [
  { id: 'emp-001', code: 'EMP-001', name: 'Nour Hassan', email: 'nour.hassan@metrixa.co', departmentId: 'dep-eng', department: 'Engineering', jobTitle: 'Senior Backend Engineer', joinDate: '2013-04-08', status: 'active' },
  { id: 'emp-002', code: 'EMP-002', name: 'Youssef Adel', email: 'youssef.adel@metrixa.co', departmentId: 'dep-sales', department: 'Sales', jobTitle: 'Account Executive', joinDate: '2021-09-01', status: 'active' },
  { id: 'emp-003', code: 'EMP-003', name: 'Salma Fathy', email: 'salma.fathy@metrixa.co', departmentId: 'dep-fin', department: 'Finance', jobTitle: 'Financial Analyst', joinDate: '2018-02-19', status: 'active' },
  { id: 'emp-004', code: 'EMP-004', name: 'Karim Mostafa', email: 'karim.mostafa@metrixa.co', departmentId: 'dep-eng', department: 'Engineering', jobTitle: 'Frontend Developer', joinDate: '2024-06-03', status: 'active' },
  { id: 'emp-005', code: 'EMP-005', name: 'Aya Ibrahim', email: 'aya.ibrahim@metrixa.co', departmentId: 'dep-people', department: 'People & Culture', jobTitle: 'HR Specialist', joinDate: '2020-11-16', status: 'active' },
  { id: 'emp-006', code: 'EMP-006', name: 'Omar El-Sayed', email: 'omar.elsayed@metrixa.co', departmentId: 'dep-ops', department: 'Operations', jobTitle: 'Operations Lead', joinDate: '2015-01-12', status: 'active' },
  { id: 'emp-007', code: 'EMP-007', name: 'Mariam Fouad', email: 'mariam.fouad@metrixa.co', departmentId: 'dep-sales', department: 'Sales', jobTitle: 'Sales Manager', joinDate: '2019-07-22', status: 'active' },
  { id: 'emp-008', code: 'EMP-008', name: 'Ahmed Zaki', email: 'ahmed.zaki@metrixa.co', departmentId: 'dep-fin', department: 'Finance', jobTitle: 'Accountant', joinDate: '2025-03-10', status: 'active' },
  { id: 'emp-009', code: 'EMP-009', name: 'Laila Nabil', email: 'laila.nabil@metrixa.co', departmentId: 'dep-eng', department: 'Engineering', jobTitle: 'QA Engineer', joinDate: '2022-05-30', status: 'active' },
  { id: 'emp-010', code: 'EMP-010', name: 'Hassan Riad', email: 'hassan.riad@metrixa.co', departmentId: 'dep-ops', department: 'Operations', jobTitle: 'Warehouse Supervisor', joinDate: '2016-08-01', status: 'active' },
]

export const seedRoles = [
  { id: 'role-admin', name: 'Admin', description: 'Full access to every page and setting.', permissions: ['employees.view', 'employees.manage', 'leaves.view', 'leaves.create', 'leaves.approve', 'reports.view', 'settings.manage'] },
  { id: 'role-hr', name: 'HR Manager', description: 'Runs leave records and employee data.', permissions: ['employees.view', 'employees.manage', 'leaves.view', 'leaves.create', 'leaves.approve', 'reports.view'] },
  { id: 'role-manager', name: 'Line Manager', description: 'Reviews leave for their own team.', permissions: ['employees.view', 'leaves.view', 'leaves.approve', 'reports.view'] },
  { id: 'role-employee', name: 'Employee', description: 'Sees their own balance and requests leave.', permissions: ['leaves.view', 'leaves.create'] },
]

const rawLeaves = [
  ['emp-001', 'annual', '2026-02-09', '2026-02-13', 'Family trip to Alexandria'],
  ['emp-001', 'casual', '2026-10-06', '2026-10-08', 'Personal errands'],
  ['emp-001', 'annual', '2026-12-10', '2026-12-11', 'Long weekend'],
  ['emp-002', 'annual', '2026-03-02', '2026-03-06', 'Spring break'],
  ['emp-002', 'annual', '2026-08-17', '2026-08-19', 'Wedding in Cairo'],
  ['emp-002', 'annual', '2026-12-14', '2026-12-18', 'Year end holiday'],
  ['emp-003', 'annual', '2026-01-19', '2026-01-30', 'Umrah'],
  ['emp-004', 'annual', '2026-01-04', '2026-01-15', 'Honeymoon'],
  ['emp-004', 'annual', '2026-06-01', '2026-06-05', 'Moving house'],
  ['emp-004', 'annual', '2026-09-14', '2026-09-18', 'Exam week'],
  ['emp-004', 'annual', '2026-12-07', '2026-12-08', 'Personal'],
  ['emp-005', 'casual', '2026-02-23', '2026-02-24', 'Sick child'],
  ['emp-005', 'annual', '2026-11-16', '2026-11-18', 'Short break'],
  ['emp-005', 'casual', '2026-12-21', '2026-12-22', 'Family matter'],
  ['emp-006', 'annual', '2026-04-06', '2026-04-16', 'Eid break'],
  ['emp-006', 'annual', '2026-11-09', '2026-11-11', 'Conference'],
  ['emp-007', 'annual', '2026-05-11', '2026-05-15', 'Vacation'],
  ['emp-007', 'annual', '2026-12-27', '2026-12-31', 'New year'],
  ['emp-008', 'annual', '2026-07-06', '2026-07-09', 'Summer break'],
  ['emp-009', 'annual', '2026-06-22', '2026-06-25', 'Family visit'],
  ['emp-009', 'annual', '2026-10-20', '2026-10-21', 'Personal'],
  ['emp-009', 'official', '2026-12-09', '2026-12-09', 'Public holiday'],
  ['emp-010', 'annual', '2026-08-03', '2026-08-09', 'Summer holiday'],
  ['emp-001', 'official', '2026-01-07', '2026-01-07', 'Coptic Christmas'],
  ['emp-003', 'official', '2026-01-07', '2026-01-07', 'Coptic Christmas'],
]

export const seedLeaves = rawLeaves.map(([employeeId, type, from, to, note], index) => {
  const employee = seedEmployees.find((e) => e.id === employeeId)
  return {
    id: `lv-${String(index + 1).padStart(3, '0')}`,
    employeeId,
    employeeCode: employee.code,
    employeeName: employee.name,
    department: employee.department,
    type,
    from,
    to,
    days: daysInclusive(from, to),
    note,
    createdAt: `${from}T09:00:00.000Z`,
  }
})

export function buildSeed() {
  return {
    employees: seedEmployees.map((e) => ({ ...e })),
    leaves: seedLeaves.map((l) => ({ ...l })),
    departments: seedDepartments.map((d) => ({ ...d })),
    roles: seedRoles.map((r) => ({ ...r })),
    settings: { ...DEFAULT_SETTINGS },
  }
}
