// System Roles
export const ROLES = {
  TEST_MANAGER: {
    id: 'TEST_MANAGER',
    label: 'Test Manager',
    shortLabel: 'Manager',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Overall QA strategy, cycle sign-off, requirement coverage & release reports',
  },
  TESTER: {
    id: 'TESTER',
    label: 'QA Tester',
    shortLabel: 'Tester',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Design test cases, execute level-wise runs, record results & log defects',
  },
  DEVELOPER: {
    id: 'DEVELOPER',
    label: 'Developer',
    shortLabel: 'Developer',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    description: 'Inspect assigned defects, submit code fixes, provide fix logs & root causes',
  },
  ADMIN: {
    id: 'ADMIN',
    label: 'Administrator',
    shortLabel: 'Admin',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'User access control, system audit logs, environment config & database management',
  },
};

// Testing Levels
export const TEST_LEVELS = {
  UNIT: {
    id: 'UNIT',
    label: 'Unit Testing',
    shortLabel: 'Unit',
    color: 'emerald',
    barColor: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Component, method, and function level verification',
  },
  INTEGRATION: {
    id: 'INTEGRATION',
    label: 'Integration Testing',
    shortLabel: 'Integration',
    color: 'blue',
    barColor: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'API, database interface, and cross-module communication',
  },
  SYSTEM: {
    id: 'SYSTEM',
    label: 'System Testing',
    shortLabel: 'System',
    color: 'indigo',
    barColor: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'End-to-end functional, workflow, and load testing',
  },
  ACCEPTANCE: {
    id: 'ACCEPTANCE',
    label: 'Acceptance (UAT)',
    shortLabel: 'Acceptance',
    color: 'amber',
    barColor: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Business requirements validation and user acceptance sign-off',
  },
};

// Execution Statuses
export const EXECUTION_STATUS = {
  PASS: { id: 'PASS', label: 'Pass', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAIL: { id: 'FAIL', label: 'Fail', color: 'rose', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  BLOCKED: { id: 'BLOCKED', label: 'Blocked', color: 'amber', bg: 'bg-amber-50 text-amber-800 border-amber-200' },
  SKIPPED: { id: 'SKIPPED', label: 'Skipped', color: 'slate', bg: 'bg-slate-100 text-slate-600 border-slate-200' },
  PENDING: { id: 'PENDING', label: 'Pending', color: 'sky', bg: 'bg-sky-50 text-sky-700 border-sky-200' },
};

// Defect Severity
export const DEFECT_SEVERITY = {
  CRITICAL: { id: 'CRITICAL', label: 'Critical (S1)', shortLabel: 'S1', color: 'rose', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  MAJOR: { id: 'MAJOR', label: 'Major (S2)', shortLabel: 'S2', color: 'amber', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  MINOR: { id: 'MINOR', label: 'Minor (S3)', shortLabel: 'S3', color: 'sky', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  TRIVIAL: { id: 'TRIVIAL', label: 'Trivial (S4)', shortLabel: 'S4', color: 'slate', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
};

// Defect Priority
export const DEFECT_PRIORITY = {
  P1: { id: 'P1', label: 'P1 - Immediate', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  P2: { id: 'P2', label: 'P2 - High', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  P3: { id: 'P3', label: 'P3 - Medium', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  P4: { id: 'P4', label: 'P4 - Low', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
};

// Defect Status Lifecycle
export const DEFECT_STATUS = {
  NEW: { id: 'NEW', label: 'New', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  ASSIGNED: { id: 'ASSIGNED', label: 'Assigned', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  IN_PROGRESS: { id: 'IN_PROGRESS', label: 'In Progress', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  FIXED: { id: 'FIXED', label: 'Fixed (Ready for Retest)', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  RETEST: { id: 'RETEST', label: 'Retesting', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  VERIFIED_CLOSED: { id: 'VERIFIED_CLOSED', label: 'Verified & Closed', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REOPENED: { id: 'REOPENED', label: 'Reopened', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

// Priority for Test Cases
export const TEST_PRIORITY = {
  CRITICAL: { id: 'CRITICAL', label: 'Critical', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  HIGH: { id: 'HIGH', label: 'High', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  MEDIUM: { id: 'MEDIUM', label: 'Medium', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  LOW: { id: 'LOW', label: 'Low', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
};
