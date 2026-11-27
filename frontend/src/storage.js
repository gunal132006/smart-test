import {
  initialUsers,
  initialRequirements,
  initialTestSuites,
  initialTestCases,
  initialTestCycles,
  initialExecutions,
  initialDefects,
  initialAuditLogs,
  initialReports
} from './initialData';
import { fetchAllDataFromBackend, apiPost, apiPut, apiDelete } from './api';

const STORAGE_VERSION_KEY = 'smarttest_storage_version';
const CURRENT_STORAGE_VERSION = 'clean_v2';

const STORAGE_KEYS = {
  USERS: 'smarttest_users',
  REQUIREMENTS: 'smarttest_requirements',
  SUITES: 'smarttest_suites',
  TEST_CASES: 'smarttest_test_cases',
  CYCLES: 'smarttest_cycles',
  EXECUTIONS: 'smarttest_executions',
  DEFECTS: 'smarttest_defects',
  LOGS: 'smarttest_logs',
  REPORTS: 'smarttest_reports',
  SIGN_OFF: 'smarttest_sign_off',
  CURRENT_USER: 'smarttest_current_user',
};

// One-time migration to clear legacy static seed records
try {
  if (localStorage.getItem(STORAGE_VERSION_KEY) !== CURRENT_STORAGE_VERSION) {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.setItem(STORAGE_VERSION_KEY, CURRENT_STORAGE_VERSION);
  }
} catch (e) {
  console.warn('Unable to check storage version:', e);
}

function load(key, defaultData) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultData;
  } catch (e) {
    console.warn(`Failed to read ${key} from localStorage, using fallback:`, e);
    return defaultData;
  }
}

function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Failed to save ${key} to localStorage:`, e);
  }
}

function nextSequentialId(items, prefix, padLength = 3) {
  let maxNum = 0;
  for (const item of items) {
    if (typeof item?.id === 'string' && item.id.startsWith(`${prefix}-`)) {
      const num = parseInt(item.id.slice(prefix.length + 1), 10);
      if (!Number.isNaN(num) && num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(padLength, '0')}`;
}

function syncToBackend(promiseFactory) {
  Promise.resolve()
    .then(promiseFactory)
    .catch(err => {
      console.warn('Backend sync warning:', err?.message || err);
    });
}

// In-memory state cache
let state = {
  users: load(STORAGE_KEYS.USERS, initialUsers).filter(u => u.id !== 'USR-05' && !u.name?.includes('Christy')),
  requirements: load(STORAGE_KEYS.REQUIREMENTS, initialRequirements),
  suites: load(STORAGE_KEYS.SUITES, initialTestSuites),
  testCases: load(STORAGE_KEYS.TEST_CASES, initialTestCases),
  cycles: load(STORAGE_KEYS.CYCLES, initialTestCycles),
  executions: load(STORAGE_KEYS.EXECUTIONS, initialExecutions),
  defects: load(STORAGE_KEYS.DEFECTS, initialDefects),
  logs: load(STORAGE_KEYS.LOGS, initialAuditLogs),
  reports: load(STORAGE_KEYS.REPORTS, initialReports),
  signOff: load(STORAGE_KEYS.SIGN_OFF, null),
  currentUser: (() => {
    const cur = load(STORAGE_KEYS.CURRENT_USER, initialUsers[1]);
    return cur?.id === 'USR-05' || cur?.name?.includes('Christy') ? initialUsers[1] : cur;
  })(),
};

const listeners = new Set();

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) {
    listener({ ...state });
  }
}

export function getState() {
  return { ...state };
}

export async function initBackendSync() {
  const remote = await fetchAllDataFromBackend();
  if (!remote) return false;

  const remoteUsers = Array.isArray(remote.users) && remote.users.length > 0
    ? remote.users
    : state.users;

  const matchedCurrentUser =
    remoteUsers.find(u => u.id === state.currentUser?.id) ||
    remoteUsers[1] ||
    remoteUsers[0] ||
    state.currentUser;

  state = {
    ...state,
    users: remoteUsers,
    requirements: Array.isArray(remote.requirements) ? remote.requirements : state.requirements,
    suites: Array.isArray(remote.suites) ? remote.suites : state.suites,
    testCases: Array.isArray(remote.testCases) ? remote.testCases : state.testCases,
    cycles: Array.isArray(remote.cycles) ? remote.cycles : state.cycles,
    executions: Array.isArray(remote.executions) ? remote.executions : state.executions,
    defects: Array.isArray(remote.defects) ? remote.defects : state.defects,
    logs: Array.isArray(remote.logs) ? remote.logs : state.logs,
    reports: Array.isArray(remote.reports) ? remote.reports : state.reports,
    signOff: remote.signOff !== undefined ? remote.signOff : state.signOff,
    currentUser: matchedCurrentUser,
  };

  save(STORAGE_KEYS.USERS, state.users);
  save(STORAGE_KEYS.REQUIREMENTS, state.requirements);
  save(STORAGE_KEYS.SUITES, state.suites);
  save(STORAGE_KEYS.TEST_CASES, state.testCases);
  save(STORAGE_KEYS.CYCLES, state.cycles);
  save(STORAGE_KEYS.EXECUTIONS, state.executions);
  save(STORAGE_KEYS.DEFECTS, state.defects);
  save(STORAGE_KEYS.LOGS, state.logs);
  save(STORAGE_KEYS.REPORTS, state.reports);
  save(STORAGE_KEYS.SIGN_OFF, state.signOff);
  save(STORAGE_KEYS.CURRENT_USER, state.currentUser);
  notify();
  return true;
}

// Hydrate from PostgreSQL backend on initial load
initBackendSync();

export function logAction(action, details) {
  const newLog = {
    id: `LOG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    user: `${state.currentUser.name} (${state.currentUser.role})`,
    action,
    details,
  };
  state.logs = [newLog, ...state.logs].slice(0, 50);
  save(STORAGE_KEYS.LOGS, state.logs);
  syncToBackend(() => apiPost('/logs', newLog));
  notify();
}

export function setCurrentUser(user) {
  state.currentUser = user;
  save(STORAGE_KEYS.CURRENT_USER, user);
  logAction('SWITCH_ROLE', `Active role switched to ${user.role} (${user.name})`);
  notify();
}

// --- Requirements Operations ---
export function addRequirement(req) {
  const id = nextSequentialId(state.requirements, 'REQ', 3);
  const newReq = {
    ...req,
    id,
    code: req.code || `REQ-${id.slice(4)}`,
    status: req.status || 'ACTIVE',
    version: '1.0',
  };
  state.requirements = [...state.requirements, newReq];
  save(STORAGE_KEYS.REQUIREMENTS, state.requirements);
  syncToBackend(() => apiPost('/requirements', newReq));
  logAction('CREATE_REQUIREMENT', `Added requirement ${newReq.code}: ${newReq.title}`);
  notify();
  return newReq;
}

export function updateRequirement(id, updates) {
  state.requirements = state.requirements.map(r => r.id === id ? { ...r, ...updates } : r);
  save(STORAGE_KEYS.REQUIREMENTS, state.requirements);
  syncToBackend(() => apiPut(`/requirements/${encodeURIComponent(id)}`, updates));
  logAction('UPDATE_REQUIREMENT', `Updated requirement ${id}`);
  notify();
}

// --- Test Suites Operations ---
export function addTestSuite(suite) {
  const newSuite = {
    ...suite,
    id: nextSequentialId(state.suites, 'TS', 2),
  };
  state.suites = [...state.suites, newSuite];
  save(STORAGE_KEYS.SUITES, state.suites);
  syncToBackend(() => apiPost('/suites', newSuite));
  logAction('CREATE_SUITE', `Created test suite ${newSuite.name}`);
  notify();
  return newSuite;
}

// --- Test Cases Operations ---
export function addTestCase(tc) {
  const id = nextSequentialId(state.testCases, 'TC', 3);
  const newTC = {
    ...tc,
    id,
    code: tc.code || id,
    status: tc.status || 'ACTIVE',
    version: '1.0',
    author: state.currentUser.name,
  };
  state.testCases = [...state.testCases, newTC];
  save(STORAGE_KEYS.TEST_CASES, state.testCases);
  syncToBackend(() => apiPost('/test-cases', newTC));
  logAction('CREATE_TEST_CASE', `Authored test case ${newTC.code}: ${newTC.title}`);
  notify();
  return newTC;
}

export function updateTestCase(id, updates) {
  let updatedTC = null;
  state.testCases = state.testCases.map(tc => {
    if (tc.id === id) {
      let nextVersion = tc.version || '1.0';
      if (updates.steps || updates.expectedResult || updates.title) {
        const parts = nextVersion.split('.');
        const minor = parseInt(parts[1] || '0', 10) + 1;
        nextVersion = `${parts[0] || '1'}.${minor}`;
      }
      updatedTC = { ...tc, ...updates, version: nextVersion };
      return updatedTC;
    }
    return tc;
  });
  save(STORAGE_KEYS.TEST_CASES, state.testCases);
  if (updatedTC) {
    syncToBackend(() => apiPut(`/test-cases/${encodeURIComponent(id)}`, updatedTC));
  }
  logAction('UPDATE_TEST_CASE', `Updated test case ${id}`);
  notify();
}

export function deleteTestCase(id) {
  const tc = state.testCases.find(t => t.id === id);
  state.testCases = state.testCases.filter(t => t.id !== id);
  save(STORAGE_KEYS.TEST_CASES, state.testCases);
  syncToBackend(() => apiDelete(`/test-cases/${encodeURIComponent(id)}`));
  logAction('DELETE_TEST_CASE', `Removed test case ${tc?.code || id}`);
  notify();
}

// --- Test Cycles Operations (Level Planner) ---
export function addTestCycle(cycle) {
  const newCycle = {
    ...cycle,
    id: nextSequentialId(state.cycles, 'CYC', 2),
    status: 'PLANNED',
    plannedBy: state.currentUser.name,
    startDate: new Date().toISOString().split('T')[0],
    completedDate: null,
  };
  state.cycles = [...state.cycles, newCycle];
  save(STORAGE_KEYS.CYCLES, state.cycles);
  syncToBackend(() => apiPost('/test-cycles', newCycle));
  logAction('CREATE_CYCLE', `Planned ${newCycle.testLevel} test cycle: ${newCycle.title}`);
  notify();
  return newCycle;
}

export function updateTestCycle(id, updates) {
  state.cycles = state.cycles.map(c => c.id === id ? { ...c, ...updates } : c);
  save(STORAGE_KEYS.CYCLES, state.cycles);
  syncToBackend(() => apiPut(`/test-cycles/${encodeURIComponent(id)}`, updates));
  logAction('UPDATE_CYCLE', `Updated test cycle ${id}`);
  notify();
}

// --- Executions Operations (Test Runner & Result Recorder) ---
export function recordExecution({ cycleId, testCaseId, status, actualResult, notes, durationSeconds, defectId }) {
  const existingIdx = state.executions.findIndex(e => e.cycleId === cycleId && e.testCaseId === testCaseId);
  const newExec = {
    id: existingIdx >= 0 ? state.executions[existingIdx].id : nextSequentialId(state.executions, 'EXEC', 3),
    cycleId,
    testCaseId,
    status,
    actualResult: actualResult || `Result: ${status}`,
    notes: notes || '',
    durationSeconds: durationSeconds || 5,
    executedBy: state.currentUser.name,
    executedAt: new Date().toISOString(),
    defectId: defectId || null,
  };

  if (existingIdx >= 0) {
    state.executions[existingIdx] = newExec;
  } else {
    state.executions = [...state.executions, newExec];
  }

  const cycle = state.cycles.find(c => c.id === cycleId);
  if (cycle && cycle.status === 'PLANNED') {
    state.cycles = state.cycles.map(c => c.id === cycleId ? { ...c, status: 'IN_PROGRESS' } : c);
    save(STORAGE_KEYS.CYCLES, state.cycles);
    syncToBackend(() => apiPut(`/test-cycles/${encodeURIComponent(cycleId)}`, { status: 'IN_PROGRESS' }));
  }

  save(STORAGE_KEYS.EXECUTIONS, state.executions);
  syncToBackend(() => apiPost('/executions', newExec));
  logAction(`EXECUTION_${status}`, `Recorded ${status} for ${testCaseId} in cycle ${cycleId}`);
  notify();
  return newExec;
}

// --- Defects Operations (Defect Tracking & Lifecycle) ---
export function addDefect(defect) {
  const id = nextSequentialId(state.defects, 'DEF', 3);
  const newDefect = {
    ...defect,
    id,
    code: id,
    status: defect.status || 'NEW',
    reportedBy: state.currentUser.name,
    createdAt: new Date().toISOString(),
    retestPending: false,
    resolutionSummary: '',
  };
  state.defects = [newDefect, ...state.defects];
  save(STORAGE_KEYS.DEFECTS, state.defects);
  syncToBackend(() => apiPost('/defects', newDefect));
  logAction('LOG_DEFECT', `Logged defect ${newDefect.code} (${newDefect.severity}): ${newDefect.title}`);
  notify();
  return newDefect;
}

export function updateDefect(id, updates) {
  let updatedDefect = null;
  state.defects = state.defects.map(d => {
    if (d.id === id) {
      const updated = { ...d, ...updates };
      if (updates.status === 'FIXED') {
        updated.retestPending = true;
      } else if (updates.status === 'VERIFIED_CLOSED') {
        updated.retestPending = false;
      }
      updatedDefect = updated;
      return updated;
    }
    return d;
  });
  save(STORAGE_KEYS.DEFECTS, state.defects);
  if (updatedDefect) {
    syncToBackend(() => apiPut(`/defects/${encodeURIComponent(id)}`, updatedDefect));
  }
  logAction('UPDATE_DEFECT', `Updated defect ${id}: ${updates.status || 'details'}`);
  notify();
}

// --- Reports & Release Sign-Off Operations ---
export function saveReportSnapshot(report) {
  const newReport = {
    ...report,
    id: `RPT-${Date.now().toString(36).toUpperCase()}`,
    savedAt: new Date().toISOString(),
    savedBy: `${state.currentUser.name} (${state.currentUser.role})`,
  };
  state.reports = [newReport, ...state.reports];
  save(STORAGE_KEYS.REPORTS, state.reports);
  syncToBackend(() => apiPost('/reports', newReport));
  logAction('SAVE_REPORT', `Saved ${report.typeLabel || report.type} report snapshot (${newReport.id})`);
  notify();
  return newReport;
}

export function deleteReportSnapshot(id) {
  state.reports = state.reports.filter(r => r.id !== id);
  save(STORAGE_KEYS.REPORTS, state.reports);
  syncToBackend(() => apiDelete(`/reports/${encodeURIComponent(id)}`));
  logAction('DELETE_REPORT', `Removed saved report snapshot ${id}`);
  notify();
}

export function setReleaseSignOff(record) {
  state.signOff = record;
  save(STORAGE_KEYS.SIGN_OFF, record);
  if (record) {
    syncToBackend(() => apiPost('/sign-off', record));
  } else {
    syncToBackend(() => apiDelete('/sign-off'));
  }
  logAction(
    record ? 'APPROVE_SIGN_OFF' : 'REVOKE_SIGN_OFF',
    record ? `Approved release sign-off (${record.by})` : 'Revoked release sign-off'
  );
  notify();
}

// Reset database to clean initial state
export function resetDatabase() {
  Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));

  state = {
    users: state.users?.length ? state.users : initialUsers,
    requirements: initialRequirements,
    suites: initialTestSuites,
    testCases: initialTestCases,
    cycles: initialTestCycles,
    executions: initialExecutions,
    defects: initialDefects,
    logs: initialAuditLogs,
    reports: initialReports,
    signOff: null,
    currentUser: state.users?.[1] || initialUsers[1],
  };

  syncToBackend(() => apiPost('/reset'));
  logAction('RESET_DATABASE', 'Cleared workspace records');
  notify();
}
