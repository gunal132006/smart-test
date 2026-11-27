import { TEST_LEVELS, DEFECT_SEVERITY } from './types';
import {
  initialRequirements,
  initialTestCases,
  initialExecutions,
  initialDefects
} from './initialData';

/**
 * Filter executions by test cycle and date range window.
 * @param {Array} executions
 * @param {{ cycleId?: string, dateRange?: 'ALL'|'24H'|'7D'|'30D', nowMs?: number }} options
 */
export function filterExecutions(executions = [], { cycleId = 'ALL', dateRange = 'ALL', nowMs = Date.now() } = {}) {
  const windowMs =
    dateRange === '24H'
      ? 24 * 60 * 60 * 1000
      : dateRange === '7D'
      ? 7 * 24 * 60 * 60 * 1000
      : dateRange === '30D'
      ? 30 * 24 * 60 * 60 * 1000
      : null;

  return executions.filter(ex => {
    if (cycleId !== 'ALL' && ex.cycleId !== cycleId) {
      return false;
    }
    if (windowMs !== null) {
      const ts = new Date(ex.executedAt).getTime();
      if (Number.isNaN(ts) || nowMs - ts > windowMs) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Compute execution counts and pass rate.
 * Denominator = all recorded execution outcomes (PASS + FAIL + BLOCKED + SKIPPED).
 */
export function computeExecutionMetrics(executions = []) {
  const totalRuns = executions.length;
  const passCount = executions.filter(e => e.status === 'PASS').length;
  const failCount = executions.filter(e => e.status === 'FAIL').length;
  const blockedCount = executions.filter(e => e.status === 'BLOCKED').length;
  const skippedCount = executions.filter(e => e.status === 'SKIPPED').length;

  const passRate = totalRuns > 0 ? Math.round((passCount / totalRuns) * 100) : 0;
  const passPct = totalRuns > 0 ? (passCount / totalRuns) * 100 : 0;
  const failPct = totalRuns > 0 ? (failCount / totalRuns) * 100 : 0;
  const blockedPct = totalRuns > 0 ? (blockedCount / totalRuns) * 100 : 0;
  const skippedPct = totalRuns > 0 ? (skippedCount / totalRuns) * 100 : 0;

  return {
    totalRuns,
    passCount,
    failCount,
    blockedCount,
    skippedCount,
    passRate,
    passRatioLabel: `${passCount}/${totalRuns}`,
    passPct,
    failPct,
    blockedPct,
    skippedPct,
  };
}

/**
 * Compute project-wide requirement traceability coverage.
 */
export function computeCoverageMetrics(requirements = [], testCases = []) {
  const totalReqs = requirements.length;
  const linkedReqIds = new Set(testCases.map(tc => tc.requirementId).filter(Boolean));
  const coveredReqs = requirements.filter(r => linkedReqIds.has(r.id)).length;
  const uncoveredReqs = totalReqs - coveredReqs;
  const coverageRate = totalReqs > 0 ? Math.round((coveredReqs / totalReqs) * 100) : 0;

  return {
    totalReqs,
    coveredReqs,
    uncoveredReqs,
    coverageRate,
    coverageRatioLabel: `${coveredReqs}/${totalReqs}`,
  };
}

/**
 * Compute level-wise test counts and execution pass rates.
 */
export function computeLevelStats(testCases = [], executions = []) {
  return Object.values(TEST_LEVELS).map(lvl => {
    const tcs = testCases.filter(t => t.testLevel === lvl.id);
    const tcIds = new Set(tcs.map(t => t.id));
    const execs = executions.filter(e => tcIds.has(e.testCaseId));
    const passed = execs.filter(e => e.status === 'PASS').length;
    const failed = execs.filter(e => e.status === 'FAIL').length;
    const rate = execs.length > 0 ? Math.round((passed / execs.length) * 100) : 0;
    const runPct = tcs.length > 0 ? Math.min(100, Math.round((execs.length / tcs.length) * 100)) : 0;

    return {
      ...lvl,
      totalCount: tcs.length,
      execCount: execs.length,
      passedCount: passed,
      failedCount: failed,
      passRate: rate,
      runPct,
    };
  });
}

/**
 * Compute project-wide defect counts, severity breakdown, and prioritized attention list.
 */
export function computeDefectMetrics(defects = []) {
  const totalDefects = defects.length;
  const openDefects = defects.filter(d => d.status !== 'VERIFIED_CLOSED');
  const closedDefects = defects.filter(d => d.status === 'VERIFIED_CLOSED');

  const criticalOpen = openDefects.filter(d => d.severity === 'CRITICAL');
  const majorOpen = openDefects.filter(d => d.severity === 'MAJOR');
  const retestReady = openDefects.filter(d => d.status === 'FIXED' || d.status === 'RETEST' || d.retestPending);

  const severityBreakdown = Object.values(DEFECT_SEVERITY).map(sev => {
    const total = defects.filter(d => d.severity === sev.id).length;
    const open = openDefects.filter(d => d.severity === sev.id).length;
    const pct = totalDefects > 0 ? Math.round((total / totalDefects) * 100) : 0;
    return {
      ...sev,
      total,
      open,
      pct,
    };
  });

  // Sort open defects so Critical blockers and Retest-ready items appear first
  const attentionList = [...openDefects].sort((a, b) => {
    const score = d => {
      let s = 0;
      if (d.severity === 'CRITICAL') s += 100;
      else if (d.severity === 'MAJOR') s += 40;
      else if (d.severity === 'MINOR') s += 10;
      if (d.status === 'FIXED' || d.status === 'RETEST' || d.retestPending) s += 50;
      return s;
    };
    return score(b) - score(a);
  });

  return {
    totalDefects,
    openDefects,
    closedDefects,
    criticalOpen,
    majorOpen,
    retestReady,
    severityBreakdown,
    attentionList,
  };
}

/**
 * Reliably detect if the current state is unmodified seeded demo data.
 */
export function isSeededDemoData(state) {
  if (!state) return false;
  const { requirements = [], testCases = [], executions = [], defects = [] } = state;
  if (
    requirements.length === 0 ||
    requirements.length !== initialRequirements.length ||
    testCases.length !== initialTestCases.length ||
    executions.length !== initialExecutions.length ||
    defects.length !== initialDefects.length
  ) {
    return false;
  }

  const reqMatch = requirements.every((r, i) => r.id === initialRequirements[i].id);
  const tcMatch = testCases.every((t, i) => t.id === initialTestCases[i].id && t.version === initialTestCases[i].version);
  const exMatch = executions.every((e, i) => e.id === initialExecutions[i].id && e.status === initialExecutions[i].status);
  const defMatch = defects.every((d, i) => d.id === initialDefects[i].id && d.status === initialDefects[i].status);

  return reqMatch && tcMatch && exMatch && defMatch;
}
