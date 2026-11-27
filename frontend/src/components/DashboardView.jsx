import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Bug,
  PlayCircle,
  FileBarChart2,
  ShieldAlert,
  ArrowRight,
  Plus,
  RefreshCw,
  MoreHorizontal,
  AlertCircle,
  RotateCcw
} from 'lucide-react';
import { TEST_LEVELS, DEFECT_SEVERITY, DEFECT_STATUS } from '../types';
import {
  filterExecutions,
  computeExecutionMetrics,
  computeCoverageMetrics,
  computeLevelStats,
  computeDefectMetrics,
  isSeededDemoData
} from '../metrics';
import { checkBackendHealth } from '../api';
import { getState } from '../storage';
import { StatusBadge, EmptyState, ui } from './ui';

const DATE_RANGE_LABELS = {
  ALL: 'All Dates',
  '24H': 'Last 24h',
  '7D': 'Last 7 days',
  '30D': 'Last 30 days',
};

export default function DashboardView({
  state,
  onNavigate,
  onOpenDefectModal,
  onOpenDefectRecord,
  onShowToast,
}) {
  const { requirements, testCases, cycles, executions, defects, suites, currentUser } = state;

  // Scope filters (default: all cycles, all dates)
  const [selectedCycleId, setSelectedCycleId] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');

  // Refresh & API health state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date());
  const [apiError, setApiError] = useState(null);

  // Compact header overflow menu (for Reports on narrower widths)
  const [headerMoreOpen, setHeaderMoreOpen] = useState(false);
  const headerMoreRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (headerMoreRef.current && !headerMoreRef.current.contains(e.target)) {
        setHeaderMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const canRunTests = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(currentUser?.role);
  const isDemo = isSeededDemoData(state);

  // Scoped execution metrics (filtered by cycle & date range)
  const scopedExecutions = filterExecutions(executions, {
    cycleId: selectedCycleId,
    dateRange,
  });
  const execMetrics = computeExecutionMetrics(scopedExecutions);
  const levelStats = computeLevelStats(testCases, scopedExecutions);

  // Project-wide metrics (requirements, authored test cases, defects)
  const coverage = computeCoverageMetrics(requirements, testCases);
  const defectMetrics = computeDefectMetrics(defects);

  const selectedCycleObj = cycles.find(c => c.id === selectedCycleId);
  const isFiltered = selectedCycleId !== 'ALL' || dateRange !== 'ALL';
  const scopeSummary = `${selectedCycleObj ? selectedCycleObj.id : 'All Cycles'} • ${
    DATE_RANGE_LABELS[dateRange]
  }`;

  async function handleRefresh() {
    setIsRefreshing(true);
    setApiError(null);
    getState();
    const res = await checkBackendHealth();
    setIsRefreshing(false);
    if (res.connected) {
      setLastRefreshedAt(new Date());
      onShowToast?.('Dashboard metrics refreshed.');
    } else {
      setLastRefreshedAt(new Date());
      setApiError(res.error || 'REST API unreachable. Showing local browser records.');
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
            Quality Dashboard
          </h1>
          <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 font-medium whitespace-nowrap">
            {scopeSummary}
          </span>
          {isDemo && (
            <span
              title="Showing unmodified sample seed records"
              className="text-xs px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-medium whitespace-nowrap"
            >
              Demo data
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canRunTests}
            title={
              canRunTests
                ? 'Open Test Runner'
                : 'Test Manager, QA Tester, or Admin role required to execute tests'
            }
            onClick={() =>
              onNavigate(
                'execution',
                selectedCycleId !== 'ALL' ? { cycleId: selectedCycleId } : undefined
              )
            }
            className={ui.btnPrimary}
          >
            <PlayCircle className="h-4 w-4" />
            Launch Runner
          </button>

          <button type="button" onClick={onOpenDefectModal} className={ui.btnSecondary}>
            <Plus className="h-4 w-4 text-amber-600" />
            Log Defect
          </button>

          {/* Reports: visible inline on xl+, inside overflow menu on tighter widths */}
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className={`${ui.btnSecondary} hidden xl:inline-flex`}
          >
            <FileBarChart2 className="h-4 w-4 text-indigo-600" />
            Reports
          </button>

          <div className="relative xl:hidden" ref={headerMoreRef}>
            <button
              type="button"
              onClick={() => setHeaderMoreOpen(v => !v)}
              aria-expanded={headerMoreOpen}
              aria-label="More dashboard actions"
              title="More actions"
              className="h-9 w-9 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 hover:text-slate-900 flex items-center justify-center"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {headerMoreOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white border border-slate-200 shadow-lg p-1 z-30 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHeaderMoreOpen(false);
                    onNavigate('reports');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <FileBarChart2 className="h-4 w-4 text-indigo-600" />
                  Quality Reports
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scope & Refresh Toolbar */}
      <div className={`${ui.card} px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5`}>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter dashboard by test cycle"
            value={selectedCycleId}
            onChange={e => setSelectedCycleId(e.target.value)}
            className={`${ui.select} h-8 text-xs`}
          >
            <option value="ALL">All Test Cycles ({cycles.length})</option>
            {cycles.map(c => (
              <option key={c.id} value={c.id}>
                {c.id}: {c.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter dashboard by date range"
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            className={`${ui.select} h-8 text-xs`}
          >
            <option value="ALL">All Dates</option>
            <option value="24H">Last 24 Hours</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setSelectedCycleId('ALL');
                setDateRange('ALL');
              }}
              className={ui.btnGhost}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset scope
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-500 ml-auto">
          <span className="tabular-nums whitespace-nowrap">
            Updated {lastRefreshedAt.toLocaleTimeString()}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`${ui.btnSecondary} h-8 px-2.5 text-xs`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* API Error / Fallback Banner */}
      {apiError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button type="button" onClick={handleRefresh} className={ui.btnSecondary}>
            Retry
          </button>
        </div>
      )}

      {/* Critical Blocker Banner */}
      {defectMetrics.criticalOpen.length > 0 && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-lg bg-rose-100 text-rose-700 shrink-0">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-rose-900">
                Release Blocker: {defectMetrics.criticalOpen.length} Critical (S1) Defect
                {defectMetrics.criticalOpen.length > 1 ? 's' : ''} Open
              </div>
              <p className="text-xs text-rose-700 truncate">
                {defectMetrics.criticalOpen[0].code}: {defectMetrics.criticalOpen[0].title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenDefectRecord(defectMetrics.criticalOpen[0].id)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Inspect {defectMetrics.criticalOpen[0].code}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4 Compact KPI Cards (4 cols at lg+, 2 at sm, 1 at mobile) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Execution Pass Rate (Scoped) */}
        <button
          type="button"
          onClick={() =>
            onNavigate(
              'execution',
              selectedCycleId !== 'ALL' ? { cycleId: selectedCycleId } : undefined
            )
          }
          className={`${ui.card} p-3.5 text-left hover:border-indigo-300 transition-colors flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-medium text-slate-600 truncate">Execution Pass Rate</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium whitespace-nowrap">
              {isFiltered ? 'Filtered' : 'All runs'}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span
              className={`${
                execMetrics.totalRuns > 0 ? 'text-2xl' : 'text-lg'
              } font-bold text-slate-900 tabular-nums`}
            >
              {execMetrics.totalRuns > 0 ? `${execMetrics.passRate}%` : 'No runs yet'}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
              {execMetrics.totalRuns > 0 ? `${execMetrics.passRatioLabel} runs` : '0/0'}
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full transition-all"
                style={{ width: `${execMetrics.passRate}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Passed &divide; all recorded runs
            </p>
          </div>
        </button>

        {/* KPI 2: Requirements Traceability (Project-wide) */}
        <button
          type="button"
          onClick={() => onNavigate('requirements')}
          className={`${ui.card} p-3.5 text-left hover:border-indigo-300 transition-colors flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-medium text-slate-600 truncate">RTM Coverage</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium whitespace-nowrap">
              Project-wide
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span
              className={`${
                coverage.totalReqs > 0 ? 'text-2xl' : 'text-lg'
              } font-bold text-slate-900 tabular-nums`}
            >
              {coverage.totalReqs > 0 ? `${coverage.coverageRate}%` : 'No requirements yet'}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
              {coverage.coverageRatioLabel} reqs
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-indigo-600 h-1.5 rounded-full transition-all"
                style={{ width: `${coverage.coverageRate}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {coverage.uncoveredReqs} uncovered requirement{coverage.uncoveredReqs === 1 ? '' : 's'}
            </p>
          </div>
        </button>

        {/* KPI 3: Authored Test Cases (Project-wide) */}
        <button
          type="button"
          onClick={() => onNavigate('testcases')}
          className={`${ui.card} p-3.5 text-left hover:border-indigo-300 transition-colors flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">Test Cases</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium whitespace-nowrap">
              Project-wide
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {testCases.length}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
              {suites.length} suites
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3 text-indigo-600" />
              Unit through UAT
            </span>
            <span className="text-indigo-600 font-medium">Open &rarr;</span>
          </div>
        </button>

        {/* KPI 4: Active Defects (Project-wide) */}
        <button
          type="button"
          onClick={() => onNavigate('defects')}
          className={`${ui.card} p-3.5 text-left hover:border-indigo-300 transition-colors flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-medium text-slate-600 truncate">Active Defects</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium whitespace-nowrap">
              Project-wide
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {defectMetrics.openDefects.length}
            </span>
            <span className="text-xs font-medium text-teal-700 tabular-nums whitespace-nowrap">
              {defectMetrics.retestReady.length} ready for retest
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
            <span>
              {defectMetrics.criticalOpen.length} S1 • {defectMetrics.majorOpen.length} S2
            </span>
            <span className="text-indigo-600 font-medium">Board &rarr;</span>
          </div>
        </button>
      </div>

      {/* Paired Charts Row: Execution Outcomes (Donut beside Legend) + Level-Wise Execution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Execution Outcomes */}
        <div className={`${ui.card} p-4 sm:p-5 flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Execution Outcomes</h2>
              <p className="text-xs text-slate-500">
                {scopeSummary} • Denominator: all recorded runs ({execMetrics.totalRuns})
              </p>
            </div>
            <StatusBadge className="bg-slate-100 text-slate-700 border-slate-200 tabular-nums">
              {execMetrics.totalRuns} runs
            </StatusBadge>
          </div>

          {execMetrics.totalRuns > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 my-auto py-2">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 36 36"
                  role="img"
                  aria-label={`Execution outcomes: ${execMetrics.passCount} passed, ${execMetrics.failCount} failed, ${execMetrics.blockedCount} blocked, ${execMetrics.skippedCount} skipped`}
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="transparent"
                    stroke="#e2e8f0"
                    strokeWidth="4.2"
                  />
                  {execMetrics.passPct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#10b981"
                      strokeWidth="4.2"
                      strokeDasharray={`${execMetrics.passPct} 100`}
                      strokeDashoffset="0"
                    />
                  )}
                  {execMetrics.failPct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#e11d48"
                      strokeWidth="4.2"
                      strokeDasharray={`${execMetrics.failPct} 100`}
                      strokeDashoffset={`-${execMetrics.passPct}`}
                    />
                  )}
                  {execMetrics.blockedPct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#f59e0b"
                      strokeWidth="4.2"
                      strokeDasharray={`${execMetrics.blockedPct} 100`}
                      strokeDashoffset={`-${execMetrics.passPct + execMetrics.failPct}`}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold text-slate-900 tabular-nums">
                    {execMetrics.passRate}%
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {execMetrics.passRatioLabel}
                  </span>
                </div>
              </div>

              {/* Labeled Legend beside Donut */}
              <div className="grid grid-cols-2 gap-2 w-full text-xs">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200">
                  <span className="flex items-center gap-1.5 font-medium text-emerald-900">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    Passed
                  </span>
                  <span className="font-bold text-emerald-900 tabular-nums">
                    {execMetrics.passCount}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-rose-50 border border-rose-200">
                  <span className="flex items-center gap-1.5 font-medium text-rose-900">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
                    Failed
                  </span>
                  <span className="font-bold text-rose-900 tabular-nums">
                    {execMetrics.failCount}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
                  <span className="flex items-center gap-1.5 font-medium text-amber-900">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    Blocked
                  </span>
                  <span className="font-bold text-amber-900 tabular-nums">
                    {execMetrics.blockedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 border border-slate-200">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                    Skipped
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {execMetrics.skippedCount}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={PlayCircle}
              title="No runs yet"
              description="No execution records match the selected cycle and date scope."
            />
          )}
        </div>

        {/* Level-Wise Execution */}
        <div className={`${ui.card} p-4 sm:p-5 flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Level-Wise Execution</h2>
              <p className="text-xs text-slate-500">
                Runs in current scope vs. authored cases per level
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('execution')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Plan Cycles &rarr;
            </button>
          </div>

          <div className="space-y-3 my-auto">
            {levelStats.map(lvl => (
              <div key={lvl.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-slate-800">{lvl.label}</span>
                  <span className="text-slate-600 tabular-nums whitespace-nowrap">
                    {lvl.execCount}/{lvl.totalCount} runs (
                    {lvl.execCount > 0 ? `${lvl.passRate}% pass` : 'No runs'})
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all ${lvl.barColor}`}
                    style={{ width: `${lvl.runPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Active Cycles & Defects Needing Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active Cycles */}
        <div className={`${ui.card} p-4 sm:p-5 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Active Test Cycles</h2>
            <button
              type="button"
              onClick={() => onNavigate('execution')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              All Cycles &rarr;
            </button>
          </div>

          {cycles.length > 0 ? (
            <div className="space-y-2">
              {cycles.map(c => {
                const lvl = TEST_LEVELS[c.testLevel];
                const cycleExecs = executions.filter(e => e.cycleId === c.id);
                const progressPct =
                  c.testCaseIds.length > 0
                    ? Math.round((cycleExecs.length / c.testCaseIds.length) * 100)
                    : 0;
                const statusBadge =
                  c.status === 'COMPLETED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : c.status === 'IN_PROGRESS'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onNavigate('execution', { cycleId: c.id })}
                    className="w-full text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100/80 border border-slate-200 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <StatusBadge className={lvl?.badge}>{lvl?.shortLabel}</StatusBadge>
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {c.title}
                        </span>
                      </div>
                      <StatusBadge className={statusBadge}>{c.status}</StatusBadge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate">{c.environment}</span>
                      <span className="tabular-nums whitespace-nowrap">
                        {cycleExecs.length}/{c.testCaseIds.length} ({progressPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-1.5 rounded-full"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={PlayCircle}
              title="No test cycles planned"
              description="Plan a test cycle in Level Execution to track progress."
            />
          )}
        </div>

        {/* Defects Needing Attention + Severity Summary */}
        <div className={`${ui.card} p-4 sm:p-5 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Defects Needing Attention</h2>
              <p className="text-xs text-slate-500">
                Project-wide open defects prioritized by S1 blockers &amp; retest readiness
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('defects')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Defect Board &rarr;
            </button>
          </div>

          {/* Compact Severity Strip */}
          <div className="grid grid-cols-4 gap-2 text-center">
            {defectMetrics.severityBreakdown.map(sev => (
              <div
                key={sev.id}
                className="px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="text-[11px] text-slate-500 font-medium">{sev.shortLabel}</div>
                <div className="font-bold text-slate-900 tabular-nums">
                  {sev.open}
                  <span className="text-slate-400 font-normal">/{sev.total}</span>
                </div>
              </div>
            ))}
          </div>

          {defectMetrics.attentionList.length > 0 ? (
            <div className="space-y-2">
              {defectMetrics.attentionList.slice(0, 4).map(d => {
                const sev = DEFECT_SEVERITY[d.severity];
                const st = DEFECT_STATUS[d.status];
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onOpenDefectRecord(d.id)}
                    className="w-full text-left p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100/80 border border-slate-200 transition-colors space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-indigo-600">
                          {d.code}
                        </span>
                        <StatusBadge className={sev?.badge}>{sev?.shortLabel}</StatusBadge>
                        <StatusBadge className={st?.badge}>{st?.label}</StatusBadge>
                      </div>
                      {(d.status === 'FIXED' || d.retestPending) && (
                        <span className="text-[11px] font-medium text-teal-700">Retest Ready</span>
                      )}
                    </div>
                    <div className="text-xs font-medium text-slate-900 truncate">{d.title}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Bug}
              title="No open defects"
              description="All logged defects are verified and closed."
            />
          )}
        </div>
      </div>
    </div>
  );
}
