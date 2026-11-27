import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import DashboardView from './components/DashboardView';
import RequirementsView from './components/RequirementsView';
import TestCasesView from './components/TestCasesView';
import ExecutionView from './components/ExecutionView';
import DefectView from './components/DefectView';
import ReportsView from './components/ReportsView';
import PredictionView from './components/PredictionView';
import AdminView from './components/AdminView';
import ProjectInfoModal from './components/ProjectInfoModal';
import DefectFormModal from './components/DefectFormModal';
import { getState, subscribe } from './storage';
import { CheckCircle2, X } from 'lucide-react';

const VALID_TABS = new Set(NAV_ITEMS.map(item => item.id));

function getInitialTab() {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (VALID_TABS.has(hash)) return hash;
  const path = window.location.pathname.replace(/^\//, '').split('/')[0];
  if (VALID_TABS.has(path)) return path;
  return 'dashboard';
}

export default function App() {
  const [state, setState] = useState(getState());
  const [activeTab, setActiveTabState] = useState(getInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);

  // Shared Defect Modal State (for Auto-Defect on Test Failure + Manual Logging)
  const [isDefectModalOpen, setIsDefectModalOpen] = useState(false);
  const [defectPrefillData, setDefectPrefillData] = useState(null);
  const [pendingDefectCallback, setPendingDefectCallback] = useState(null);

  // Deep-link / Handoff States
  const [runnerInitialTestCase, setRunnerInitialTestCase] = useState(null);
  const [runnerInitialCycleId, setRunnerInitialCycleId] = useState(null);
  const [focusedTestCaseId, setFocusedTestCaseId] = useState(null);
  const [focusedDefectId, setFocusedDefectId] = useState(null);

  // Global Toast feedback
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback(msg => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const t = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const unsub = subscribe(setState);
    return () => unsub();
  }, []);

  const setActiveTab = useCallback((tab, options = {}) => {
    const nextTab = VALID_TABS.has(tab) ? tab : 'dashboard';
    if (options?.cycleId) {
      setRunnerInitialCycleId(options.cycleId);
      setRunnerInitialTestCase(null);
    }
    setActiveTabState(nextTab);
    if (window.location.hash !== `#/${nextTab}`) {
      window.location.hash = `#/${nextTab}`;
    }
  }, []);

  useEffect(() => {
    function handleHashChange() {
      const next = getInitialTab();
      setActiveTabState(next);
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function handleTriggerAutoDefect({ testCase, cycle, actualResult, notes, durationSeconds, onDefectSaved }) {
    setDefectPrefillData({
      title: `[${testCase?.testLevel || 'Execution'} Failure] ${testCase?.title || 'Test Execution Failure'}`,
      description: `Test execution failed in cycle "${cycle?.title || 'Active Cycle'}" (${cycle?.environment || 'Environment'}).\n\nActual Result: ${actualResult}\n\nExecution Notes: ${notes || 'None recorded'}\nDuration: ${durationSeconds}s`,
      steps: testCase?.steps?.map((s, idx) => `${idx + 1}. ${s.action} -> Expected: ${s.expected}`).join('\n') || '',
      severity: testCase?.priority === 'CRITICAL' ? 'CRITICAL' : 'MAJOR',
      testCaseId: testCase?.id,
      requirementId: testCase?.requirementId,
      testCycleId: cycle?.id,
      testLevel: testCase?.testLevel,
    });
    setPendingDefectCallback(() => onDefectSaved);
    setIsDefectModalOpen(true);
  }

  function handleOpenManualDefect() {
    setDefectPrefillData(null);
    setPendingDefectCallback(null);
    setIsDefectModalOpen(true);
  }

  function handleLaunchRunner(testCase) {
    setRunnerInitialTestCase(testCase);
    setActiveTab('execution');
  }

  function handleOpenTestCaseDesign(tcId) {
    setFocusedTestCaseId(tcId);
    setActiveTab('testcases');
  }

  function handleOpenDefectRecord(defectId) {
    setFocusedDefectId(defectId);
    setActiveTab('defects');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        onOpenInfo={() => setIsInfoModalOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onShowToast={showToast}
      />

      <div className="flex-1 flex min-w-0">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={setActiveTab}
              onOpenDefectModal={handleOpenManualDefect}
              onOpenDefectRecord={handleOpenDefectRecord}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'requirements' && (
            <RequirementsView
              state={state}
              onOpenTestCase={handleOpenTestCaseDesign}
              onLaunchRunner={handleLaunchRunner}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'testcases' && (
            <TestCasesView
              state={state}
              focusedTestCaseId={focusedTestCaseId}
              onClearFocus={() => setFocusedTestCaseId(null)}
              onLaunchRunner={handleLaunchRunner}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'execution' && (
            <ExecutionView
              state={state}
              initialTestCase={runnerInitialTestCase}
              initialCycleId={runnerInitialCycleId}
              onTriggerAutoDefect={handleTriggerAutoDefect}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'defects' && (
            <DefectView
              state={state}
              focusedDefectId={focusedDefectId}
              onClearFocus={() => setFocusedDefectId(null)}
              onLaunchRetest={handleLaunchRunner}
              onOpenCreateModal={handleOpenManualDefect}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView state={state} onShowToast={showToast} />
          )}

          {activeTab === 'prediction' && (
            <PredictionView
              state={state}
              onLaunchRunner={handleLaunchRunner}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView state={state} onShowToast={showToast} />
          )}
        </main>
      </div>

      {/* Shared Defect Creation / Auto-Dispatch Modal */}
      <DefectFormModal
        isOpen={isDefectModalOpen}
        onClose={() => {
          setIsDefectModalOpen(false);
          setPendingDefectCallback(null);
        }}
        prefillData={defectPrefillData}
        testCases={state.testCases}
        users={state.users}
        onDefectCreated={created => {
          if (pendingDefectCallback) {
            pendingDefectCallback(created);
            setPendingDefectCallback(null);
          }
          showToast(`Defect ${created.code} logged (${created.severity}).`);
        }}
      />

      {/* Platform Info Modal */}
      <ProjectInfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 max-w-sm bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-medium"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
