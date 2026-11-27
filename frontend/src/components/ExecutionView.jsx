import React, { useState, useEffect } from 'react';
import {
  PlayCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  HelpCircle,
  Plus,
  Timer,
  Pause,
  Play,
  Layers
} from 'lucide-react';
import { TEST_LEVELS, EXECUTION_STATUS } from '../types';
import { addTestCycle, recordExecution } from '../storage';
import { PageHeader, StatusBadge, EmptyState, Modal, ui } from './ui';

export default function ExecutionView({
  state,
  onTriggerAutoDefect,
  initialTestCase,
  initialCycleId,
  onShowToast,
}) {
  const { cycles, testCases, executions, currentUser } = state;

  const [activeTab, setActiveTab] = useState('runner'); // 'runner' | 'planner' | 'history'
  const [selectedCycleId, setSelectedCycleId] = useState(() => {
    if (initialCycleId) return initialCycleId;
    if (initialTestCase) {
      const matching = cycles.find(c => c.testCaseIds.includes(initialTestCase.id));
      if (matching) return matching.id;
    }
    return cycles[1]?.id || cycles[0]?.id || '';
  });
  const [selectedTestCaseId, setSelectedTestCaseId] = useState(() => {
    if (initialTestCase?.id) return initialTestCase.id;
    if (initialCycleId) {
      const cyc = cycles.find(c => c.id === initialCycleId);
      if (cyc?.testCaseIds?.[0]) return cyc.testCaseIds[0];
    }
    return testCases[0]?.id || '';
  });

  // Runner state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [checkedSteps, setCheckedSteps] = useState({});
  const [actualResultInput, setActualResultInput] = useState('');
  const [executionNotes, setExecutionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Planner modal state
  const [isNewCycleModalOpen, setIsNewCycleModalOpen] = useState(false);
  const [cycleTitle, setCycleTitle] = useState('');
  const [cycleLevel, setCycleLevel] = useState('INTEGRATION');
  const [cycleEnv, setCycleEnv] = useState('QA Staging');
  const [selectedTcIds, setSelectedTcIds] = useState([]);
  const [cycleErrors, setCycleErrors] = useState({});

  const canPlanCycles = ['TEST_MANAGER', 'ADMIN'].includes(currentUser?.role);
  const canExecuteTests = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(currentUser?.role);

  const activeCycle = cycles.find(c => c.id === selectedCycleId);
  const activeTestCase = testCases.find(tc => tc.id === selectedTestCaseId);

  // Sync if user launches runner for a different test case or cycle from another view
  const [lastInitialKey, setLastInitialKey] = useState(
    `${initialCycleId || ''}:${initialTestCase?.id || ''}`
  );
  const nextInitialKey = `${initialCycleId || ''}:${initialTestCase?.id || ''}`;
  if (nextInitialKey !== ':' && nextInitialKey !== lastInitialKey) {
    setLastInitialKey(nextInitialKey);
    if (initialCycleId) {
      setSelectedCycleId(initialCycleId);
      const cyc = cycles.find(c => c.id === initialCycleId);
      if (!initialTestCase && cyc?.testCaseIds?.[0]) {
        setSelectedTestCaseId(cyc.testCaseIds[0]);
      }
    }
    if (initialTestCase?.id) {
      setSelectedTestCaseId(initialTestCase.id);
      if (!initialCycleId) {
        const matching = cycles.find(c => c.testCaseIds.includes(initialTestCase.id));
        if (matching) setSelectedCycleId(matching.id);
      }
    }
    setActiveTab('runner');
    setTimerSeconds(0);
    setIsTimerRunning(true);
    setCheckedSteps({});
    setActualResultInput('');
    setExecutionNotes('');
  }

  // Timer tick
  useEffect(() => {
    if (!isTimerRunning || activeTab !== 'runner' || !activeTestCase) return undefined;
    const interval = setInterval(() => {
      setTimerSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, activeTab, activeTestCase]);

  function selectTestCase(tcId) {
    setSelectedTestCaseId(tcId);
    setTimerSeconds(0);
    setIsTimerRunning(true);
    setCheckedSteps({});
    setActualResultInput('');
    setExecutionNotes('');
  }

  function handleRecordResult(status) {
    if (!activeTestCase || isSubmitting || !canExecuteTests) return;
    setIsTimerRunning(false);
    setIsSubmitting(true);

    const cycleId = activeCycle?.id || cycles[0]?.id || 'CYC-01';

    if (status === 'FAIL') {
      onTriggerAutoDefect({
        testCase: activeTestCase,
        cycle: activeCycle,
        actualResult: actualResultInput.trim() || 'Observed output did not match expected criteria.',
        notes: executionNotes.trim(),
        durationSeconds: timerSeconds,
        onDefectSaved: defect => {
          recordExecution({
            cycleId,
            testCaseId: activeTestCase.id,
            status: 'FAIL',
            actualResult:
              actualResultInput.trim() || 'Observed output did not match expected criteria.',
            notes: executionNotes.trim(),
            durationSeconds: timerSeconds,
            defectId: defect.id,
          });
          onShowToast?.(`Recorded FAIL for ${activeTestCase.code} and linked ${defect.code}.`);
        },
      });
      setIsSubmitting(false);
      return;
    }

    recordExecution({
      cycleId,
      testCaseId: activeTestCase.id,
      status,
      actualResult:
        actualResultInput.trim() || `Verified outcome: ${EXECUTION_STATUS[status]?.label || status}`,
      notes: executionNotes.trim(),
      durationSeconds: timerSeconds,
    });
    onShowToast?.(`Recorded ${status} for ${activeTestCase.code}.`);

    setTimeout(() => setIsSubmitting(false), 300);
  }

  function handleCreateCycle(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!cycleTitle.trim()) nextErrors.title = 'Cycle title is required.';
    if (selectedTcIds.length === 0) {
      nextErrors.cases = 'Select at least one test case for this cycle.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setCycleErrors(nextErrors);
      return;
    }

    const newCyc = addTestCycle({
      title: cycleTitle.trim(),
      testLevel: cycleLevel,
      environment: cycleEnv.trim() || 'QA Staging',
      testCaseIds: selectedTcIds,
    });
    setSelectedCycleId(newCyc.id);
    if (selectedTcIds[0]) selectTestCase(selectedTcIds[0]);
    setIsNewCycleModalOpen(false);
    setCycleTitle('');
    setSelectedTcIds([]);
    setCycleErrors({});
    setActiveTab('runner');
    onShowToast?.(`Created test cycle "${newCyc.title}".`);
  }

  const cycleExecutions = activeCycle
    ? executions.filter(e => e.cycleId === activeCycle.id)
    : [];
  const cycleProgressPct =
    activeCycle && activeCycle.testCaseIds.length > 0
      ? Math.round((cycleExecutions.length / activeCycle.testCaseIds.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Level Execution &amp; Test Runner"
        description="Plan Unit, Integration, System, and UAT cycles, execute steps, and auto-dispatch defects on failure."
        actions={
          <div
            role="tablist"
            aria-label="Execution views"
            className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200"
          >
            {[
              { id: 'runner', label: 'Test Runner' },
              { id: 'planner', label: 'Level Planner' },
              { id: 'history', label: 'Execution History' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {/* TAB 1: TEST RUNNER */}
      {activeTab === 'runner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Rail: Cycle & Queue */}
          <div className="lg:col-span-4 space-y-4">
            <div className={`${ui.card} p-4 space-y-3`}>
              <div>
                <label htmlFor="runner-cycle-select" className={ui.label}>
                  Active Test Cycle
                </label>
                <select
                  id="runner-cycle-select"
                  value={selectedCycleId}
                  onChange={e => {
                    setSelectedCycleId(e.target.value);
                    const cyc = cycles.find(c => c.id === e.target.value);
                    if (cyc && cyc.testCaseIds.length > 0) {
                      selectTestCase(cyc.testCaseIds[0]);
                    }
                  }}
                  className={`${ui.select} w-full`}
                >
                  {cycles.map(c => (
                    <option key={c.id} value={c.id}>
                      [{TEST_LEVELS[c.testLevel]?.shortLabel || c.testLevel}] {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {activeCycle && (
                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge className={TEST_LEVELS[activeCycle.testLevel]?.badge}>
                      {TEST_LEVELS[activeCycle.testLevel]?.label}
                    </StatusBadge>
                    <span className="text-slate-500 truncate">{activeCycle.environment}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Cycle Progress</span>
                    <span className="font-semibold tabular-nums">
                      {cycleExecutions.length}/{activeCycle.testCaseIds.length} ({cycleProgressPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-1.5 rounded-full transition-all"
                      style={{ width: `${cycleProgressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className={`${ui.card} p-4 space-y-2.5`}>
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Cycle Queue ({activeCycle?.testCaseIds.length || 0})
                </h2>
              </div>

              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                {activeCycle?.testCaseIds.map(tcId => {
                  const tc = testCases.find(t => t.id === tcId);
                  if (!tc) return null;
                  const isSelected = tc.id === selectedTestCaseId;
                  const lastExec = executions.find(
                    e => e.cycleId === activeCycle.id && e.testCaseId === tc.id
                  );

                  return (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => selectTestCase(tc.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-300 text-slate-900'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-indigo-600">
                            {tc.code}
                          </span>
                          <span className="text-[11px] text-slate-400">v{tc.version}</span>
                        </div>
                        <div className="text-xs font-medium text-slate-800 truncate mt-0.5">
                          {tc.title}
                        </div>
                      </div>

                      {lastExec ? (
                        <StatusBadge className={EXECUTION_STATUS[lastExec.status]?.bg}>
                          {EXECUTION_STATUS[lastExec.status]?.label || lastExec.status}
                        </StatusBadge>
                      ) : (
                        <span className="text-[11px] text-slate-400 shrink-0">Ready</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Workspace: Runner */}
          <div className="lg:col-span-8">
            {activeTestCase ? (
              <div className={`${ui.card} p-5 space-y-5`}>
                {/* Test Case Header + Timer */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {activeTestCase.code}
                      </span>
                      <StatusBadge className={TEST_LEVELS[activeTestCase.testLevel]?.badge}>
                        {TEST_LEVELS[activeTestCase.testLevel]?.label}
                      </StatusBadge>
                      <span className="text-xs font-mono text-slate-500">v{activeTestCase.version}</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                      {activeTestCase.title}
                    </h2>
                    {activeTestCase.description && (
                      <p className="text-xs text-slate-600">{activeTestCase.description}</p>
                    )}
                  </div>

                  {/* Stopwatch */}
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 shrink-0 self-start">
                    <Timer className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                      {Math.floor(timerSeconds / 60)}:
                      {(timerSeconds % 60).toString().padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsTimerRunning(v => !v)}
                      aria-label={isTimerRunning ? 'Pause timer' : 'Resume timer'}
                      className={ui.btnGhost}
                    >
                      {isTimerRunning ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Resume
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Preconditions */}
                {activeTestCase.preconditions && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-700 block mb-0.5">Preconditions</span>
                    <span className="text-slate-600">{activeTestCase.preconditions}</span>
                  </div>
                )}

                {/* Step Checklist */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                    Step Checklist ({Object.values(checkedSteps).filter(Boolean).length}/
                    {activeTestCase.steps?.length || 0} checked)
                  </h3>
                  <div className="space-y-2">
                    {activeTestCase.steps?.map((step, idx) => {
                      const stepKey = `${activeTestCase.id}-${idx}`;
                      const checked = Boolean(checkedSteps[stepKey]);
                      return (
                        <label
                          key={idx}
                          className={`p-3 rounded-lg border flex items-start gap-3 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={e =>
                              setCheckedSteps(prev => ({ ...prev, [stepKey]: e.target.checked }))
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="font-mono text-xs font-semibold text-slate-500 mt-0.5 shrink-0">
                            {step.step || idx + 1}.
                          </span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs flex-1">
                            <div>
                              <span className="text-[11px] font-semibold text-slate-500 block">
                                Action
                              </span>
                              <span className="text-slate-900">{step.action}</span>
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold text-emerald-700 block">
                                Expected Result
                              </span>
                              <span className="text-slate-700">{step.expected}</span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Expected Final Outcome */}
                <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs">
                  <span className="font-semibold text-emerald-800 block mb-0.5">
                    Overall Expected Outcome
                  </span>
                  <span className="text-emerald-900">{activeTestCase.expectedResult}</span>
                </div>

                {/* Actual Result & Notes */}
                <div className="space-y-3 pt-3 border-t border-slate-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="runner-actual" className={ui.label}>
                        Actual Observed Result
                      </label>
                      <input
                        id="runner-actual"
                        type="text"
                        placeholder="Describe observed behavior..."
                        value={actualResultInput}
                        onChange={e => setActualResultInput(e.target.value)}
                        className={ui.input}
                      />
                    </div>
                    <div>
                      <label htmlFor="runner-notes" className={ui.label}>
                        Execution Notes / Environment
                      </label>
                      <input
                        id="runner-notes"
                        type="text"
                        placeholder="Build version, logs, or test data notes..."
                        value={executionNotes}
                        onChange={e => setExecutionNotes(e.target.value)}
                        className={ui.input}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-medium text-slate-600">
                      {canExecuteTests
                        ? 'Record execution outcome:'
                        : 'Developer role has read-only runner access.'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!canExecuteTests || isSubmitting}
                        onClick={() => handleRecordResult('PASS')}
                        className={ui.btnSuccess}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        PASS
                      </button>

                      <button
                        type="button"
                        disabled={!canExecuteTests || isSubmitting}
                        onClick={() => handleRecordResult('FAIL')}
                        title="Records FAIL and opens pre-filled Defect form"
                        className={ui.btnDanger}
                      >
                        <XCircle className="h-4 w-4" />
                        FAIL &amp; Log Defect
                      </button>

                      <button
                        type="button"
                        disabled={!canExecuteTests || isSubmitting}
                        onClick={() => handleRecordResult('BLOCKED')}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-800 border border-amber-200 text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        <AlertCircle className="h-4 w-4" />
                        BLOCKED
                      </button>

                      <button
                        type="button"
                        disabled={!canExecuteTests || isSubmitting}
                        onClick={() => handleRecordResult('SKIPPED')}
                        className={ui.btnSecondary}
                      >
                        <HelpCircle className="h-4 w-4 text-slate-500" />
                        SKIPPED
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={PlayCircle}
                title="No test case selected"
                description="Choose a test case from the cycle queue on the left to start running steps."
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEVEL PLANNER */}
      {activeTab === 'planner' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Schedule test cycles across Unit, Integration, System, and Acceptance (UAT) levels.
            </p>
            <button
              type="button"
              disabled={!canPlanCycles}
              title={canPlanCycles ? 'Create a new test cycle' : 'Test Manager or Admin role required'}
              onClick={() => {
                setCycleErrors({});
                setIsNewCycleModalOpen(true);
              }}
              className={ui.btnPrimary}
            >
              <Plus className="h-4 w-4" />
              Create Test Cycle
            </button>
          </div>

          {cycles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cycles.map(cycle => {
                const lvl = TEST_LEVELS[cycle.testLevel];
                const cycleExecs = executions.filter(e => e.cycleId === cycle.id);
                const passes = cycleExecs.filter(e => e.status === 'PASS').length;
                const fails = cycleExecs.filter(e => e.status === 'FAIL').length;
                const progressPct =
                  cycle.testCaseIds.length > 0
                    ? Math.round((cycleExecs.length / cycle.testCaseIds.length) * 100)
                    : 0;

                return (
                  <div key={cycle.id} className={`${ui.card} p-5 space-y-4`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <StatusBadge className={lvl?.badge}>{lvl?.label}</StatusBadge>
                          <span className="font-mono text-xs text-slate-400">{cycle.id}</span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900">{cycle.title}</h3>
                      </div>
                      <StatusBadge
                        className={
                          cycle.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : cycle.status === 'IN_PROGRESS'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }
                      >
                        {cycle.status}
                      </StatusBadge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-slate-400 block">Environment</span>
                        <span className="font-medium text-slate-800">{cycle.environment}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Planned By</span>
                        <span className="font-medium text-slate-800">{cycle.plannedBy}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="tabular-nums">
                          {passes} Pass • {fails} Fail
                        </span>
                        <span className="font-semibold tabular-nums">{progressPct}% complete</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2 rounded-full"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCycleId(cycle.id);
                          if (cycle.testCaseIds[0]) selectTestCase(cycle.testCaseIds[0]);
                          setActiveTab('runner');
                        }}
                        className={ui.btnSecondary}
                      >
                        <PlayCircle className="h-4 w-4 text-indigo-600" />
                        Open in Runner
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Layers}
              title="No test cycles planned"
              description="Create a level-wise test cycle to organize execution."
            />
          )}
        </div>
      )}

      {/* TAB 3: EXECUTION HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {executions.length > 0 ? (
            <div className={ui.tableWrap}>
              <table className="w-full text-left text-sm">
                <thead className={ui.tableHead}>
                  <tr>
                    <th className="py-2.5 px-4 whitespace-nowrap">Exec ID</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Cycle</th>
                    <th className="py-2.5 px-4">Test Case</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Duration</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Executed By</th>
                    <th className="py-2.5 px-4">Actual Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[...executions].reverse().map(ex => {
                    const tc = testCases.find(t => t.id === ex.testCaseId);
                    const cyc = cycles.find(c => c.id === ex.cycleId);
                    return (
                      <tr key={ex.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {ex.id}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {cyc?.id || ex.cycleId}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-xs font-semibold text-indigo-600 mr-1.5">
                            {tc?.code || ex.testCaseId}
                          </span>
                          <span className="text-xs text-slate-800">{tc?.title || ''}</span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusBadge className={EXECUTION_STATUS[ex.status]?.bg}>
                            {EXECUTION_STATUS[ex.status]?.label || ex.status}
                          </StatusBadge>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {ex.durationSeconds}s
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {ex.executedBy}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                          {ex.actualResult}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={PlayCircle}
              title="No execution history yet"
              description="Run a test case in the Test Runner to record pass/fail outcomes."
            />
          )}
        </div>
      )}

      {/* Create Test Cycle Modal */}
      <Modal
        isOpen={isNewCycleModalOpen}
        onClose={() => setIsNewCycleModalOpen(false)}
        title="Plan Level-Wise Test Cycle"
        subtitle="Group authored test cases into a scheduled execution cycle."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsNewCycleModalOpen(false)}
              className={ui.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" form="create-cycle-form" className={ui.btnPrimary}>
              Create Cycle
            </button>
          </>
        }
      >
        <form id="create-cycle-form" onSubmit={handleCreateCycle} noValidate className="space-y-4">
          <div>
            <label htmlFor="cycle-title" className={ui.label}>
              Cycle Title *
            </label>
            <input
              id="cycle-title"
              type="text"
              placeholder="e.g. Cycle 5: Release Regression Sweep"
              value={cycleTitle}
              onChange={e => {
                setCycleTitle(e.target.value);
                if (cycleErrors.title) setCycleErrors(prev => ({ ...prev, title: '' }));
              }}
              className={ui.input}
            />
            {cycleErrors.title && <p className="text-xs text-rose-600 mt-1">{cycleErrors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cycle-level" className={ui.label}>
                Testing Level
              </label>
              <select
                id="cycle-level"
                value={cycleLevel}
                onChange={e => setCycleLevel(e.target.value)}
                className={`${ui.select} w-full`}
              >
                {Object.values(TEST_LEVELS).map(l => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cycle-env" className={ui.label}>
                Target Environment
              </label>
              <input
                id="cycle-env"
                type="text"
                value={cycleEnv}
                onChange={e => setCycleEnv(e.target.value)}
                className={ui.input}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={ui.label}>Select Test Cases ({selectedTcIds.length} selected) *</label>
              <button
                type="button"
                onClick={() => {
                  const matching = testCases.filter(tc => tc.testLevel === cycleLevel).map(tc => tc.id);
                  setSelectedTcIds(matching.length > 0 ? matching : testCases.map(tc => tc.id));
                  setCycleErrors(prev => ({ ...prev, cases: '' }));
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Select matching level
              </button>
            </div>

            {cycleErrors.cases && <p className="text-xs text-rose-600 mb-1">{cycleErrors.cases}</p>}

            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
              {testCases.map(tc => {
                const checked = selectedTcIds.includes(tc.id);
                return (
                  <label
                    key={tc.id}
                    className="flex items-center gap-2.5 p-2.5 hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={e => {
                        setSelectedTcIds(prev =>
                          e.target.checked ? [...prev, tc.id] : prev.filter(id => id !== tc.id)
                        );
                        setCycleErrors(prev => ({ ...prev, cases: '' }));
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-mono font-semibold text-indigo-600 shrink-0">{tc.code}</span>
                    <span className="text-slate-800 truncate flex-1">{tc.title}</span>
                    <StatusBadge className={TEST_LEVELS[tc.testLevel]?.badge}>
                      {TEST_LEVELS[tc.testLevel]?.shortLabel}
                    </StatusBadge>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
