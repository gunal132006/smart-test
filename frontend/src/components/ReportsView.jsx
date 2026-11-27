import React, { useState } from 'react';
import {
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Save,
  Trash2,
  FileText
} from 'lucide-react';
import { TEST_LEVELS } from '../types';
import {
  computeExecutionMetrics,
  computeCoverageMetrics,
  computeDefectMetrics,
  computeLevelStats
} from '../metrics';
import { saveReportSnapshot, deleteReportSnapshot, setReleaseSignOff } from '../storage';
import { PageHeader, StatusBadge, EmptyState, ui } from './ui';

export default function ReportsView({ state, onShowToast }) {
  const {
    requirements,
    testCases,
    executions,
    defects,
    users,
    currentUser,
    reports = [],
    signOff: signOffRecord,
  } = state;
  const [selectedReport, setSelectedReport] = useState('executive'); // 'executive' | 'rtm' | 'defects' | 'levelwise'

  const canSignOff = ['TEST_MANAGER', 'ADMIN'].includes(currentUser?.role);

  // Shared metric computations
  const { totalRuns: totalExecs, passRate } = computeExecutionMetrics(executions);
  const { coveredReqs, coverageRate } = computeCoverageMetrics(requirements, testCases);
  const { openDefects, criticalOpen: criticalDefects } = computeDefectMetrics(defects);
  const levelStats = computeLevelStats(testCases, executions);

  function exportCSV(reportType) {
    let csvContent = 'data:text/csv;charset=utf-8,';

    if (reportType === 'rtm') {
      csvContent += 'Requirement ID,Code,Title,Module,Priority,Linked Test Cases,Coverage Status\n';
      requirements.forEach(r => {
        const tcs = testCases
          .filter(t => t.requirementId === r.id)
          .map(t => t.code)
          .join('; ');
        csvContent += `"${r.id}","${r.code}","${r.title}","${r.module}","${r.priority}","${tcs}","${
          tcs ? 'COVERED' : 'UNCOVERED'
        }"\n`;
      });
    } else if (reportType === 'defects') {
      csvContent += 'Defect ID,Title,Severity,Priority,Status,Assignee,Reporter,Linked Test Case\n';
      defects.forEach(d => {
        csvContent += `"${d.code}","${d.title}","${d.severity}","${d.priority}","${d.status}","${
          d.assignedTo || ''
        }","${d.reportedBy}","${d.testCaseId || ''}"\n`;
      });
    } else if (reportType === 'levelwise') {
      csvContent += 'Testing Level,Total Tests,Executed,Passed,Failed,Pass Rate\n';
      Object.values(TEST_LEVELS).forEach(lvl => {
        const tcs = testCases.filter(t => t.testLevel === lvl.id);
        const tcIds = new Set(tcs.map(t => t.id));
        const execs = executions.filter(e => tcIds.has(e.testCaseId));
        const passed = execs.filter(e => e.status === 'PASS').length;
        const failed = execs.filter(e => e.status === 'FAIL').length;
        const rate = execs.length > 0 ? Math.round((passed / execs.length) * 100) : 0;
        csvContent += `"${lvl.label}","${tcs.length}","${execs.length}","${passed}","${failed}","${rate}%"\n`;
      });
    } else {
      csvContent += 'Metric,Value\n';
      csvContent += `"Total Test Cases","${testCases.length}"\n`;
      csvContent += `"Total Executions","${totalExecs}"\n`;
      csvContent += `"Pass Rate","${passRate}%"\n`;
      csvContent += `"Requirement Coverage","${coverageRate}%"\n`;
      csvContent += `"Total Defects","${defects.length}"\n`;
      csvContent += `"Open Defects","${openDefects.length}"\n`;
      csvContent += `"Critical Open Defects","${criticalDefects.length}"\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `SmartTest_${reportType}_Report_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast?.(`Exported ${reportType.toUpperCase()} report as CSV.`);
  }

  function handlePrint() {
    window.print();
  }

  function handleToggleSignOff() {
    if (!canSignOff) return;
    if (signOffRecord) {
      setReleaseSignOff(null);
      onShowToast?.('Release sign-off revoked.');
    } else {
      setReleaseSignOff({
        by: `${currentUser.name} (${currentUser.role})`,
        date: new Date().toLocaleDateString(),
      });
      onShowToast?.('Release quality gate approved and saved to localStorage.');
    }
  }

  function handleSaveReport() {
    const saved = saveReportSnapshot({
      type: selectedReport,
      typeLabel: activeTabLabel,
      metrics: {
        totalRequirements: requirements.length,
        coveredRequirements: coveredReqs,
        coverageRate,
        totalTestCases: testCases.length,
        totalExecutions: totalExecs,
        passRate,
        openDefects: openDefects.length,
        criticalDefects: criticalDefects.length,
        signedOff: Boolean(signOffRecord),
      },
    });
    onShowToast?.(`Saved ${saved.typeLabel} snapshot (${saved.id}) to localStorage.`);
  }

  const reportTabs = [
    { id: 'executive', label: 'Executive Release Sign-Off' },
    { id: 'rtm', label: 'RTM Audit' },
    { id: 'defects', label: 'Defect Analysis' },
    { id: 'levelwise', label: 'Level-Wise Summary' },
  ];

  const activeTabLabel = reportTabs.find(r => r.id === selectedReport)?.label;

  return (
    <div className="space-y-5">
      <div className="no-print">
        <PageHeader
          title="Quality Reports &amp; Release Sign-Off"
          description="Audit release readiness gates, export CSV datasets, and print formal QA sign-off reports."
          actions={
            <>
              <button
                type="button"
                onClick={handleSaveReport}
                className={ui.btnSecondary}
              >
                <Save className="h-4 w-4 text-indigo-600" />
                Save Report
              </button>
              <button
                type="button"
                onClick={() => exportCSV(selectedReport)}
                className={ui.btnSecondary}
              >
                <Download className="h-4 w-4 text-emerald-600" />
                Export CSV
              </button>
              <button type="button" onClick={handlePrint} className={ui.btnPrimary}>
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
            </>
          }
        />
      </div>

      {/* Report Tabs */}
      <div
        role="tablist"
        aria-label="Report types"
        className="no-print flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit"
      >
        {reportTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selectedReport === tab.id}
            onClick={() => setSelectedReport(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              selectedReport === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Report Viewport */}
      <div className={`${ui.card} print-only-container p-5 sm:p-6 space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <span className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
              SmartTest QA Audit • {activeTabLabel}
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Quality Audit &amp; Release Readiness Report
            </h2>
          </div>
          <div className="text-xs text-slate-500 sm:text-right font-mono">
            <div>Date: {new Date().toLocaleDateString()}</div>
            <div>
              Prepared by: {currentUser.name} ({currentUser.role})
            </div>
          </div>
        </div>

        {/* 1. EXECUTIVE SIGN-OFF */}
        {selectedReport === 'executive' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Release Quality Gate Criteria
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`p-4 rounded-xl border ${
                    passRate >= 80
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Pass Rate Gate (&ge;80%)</span>
                    {passRate >= 80 ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600" />
                    )}
                  </div>
                  <div className="text-2xl font-bold mt-2 tabular-nums">{passRate}%</div>
                  <span className="text-xs">{passRate >= 80 ? 'Gate PASSED' : 'Gate FAILED'}</span>
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    criticalDefects.length === 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Zero Critical Bugs (S1)</span>
                    {criticalDefects.length === 0 ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600" />
                    )}
                  </div>
                  <div className="text-2xl font-bold mt-2 tabular-nums">
                    {criticalDefects.length} Open
                  </div>
                  <span className="text-xs">
                    {criticalDefects.length === 0 ? 'Gate PASSED' : 'Release Blocker'}
                  </span>
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    coverageRate >= 75
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>RTM Coverage (&ge;75%)</span>
                    {coverageRate >= 75 ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                  </div>
                  <div className="text-2xl font-bold mt-2 tabular-nums">{coverageRate}%</div>
                  <span className="text-xs">
                    {coveredReqs}/{requirements.length} Requirements Covered
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Release Sign-Off Decision</h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  {signOffRecord
                    ? `Approved by ${signOffRecord.by} on ${signOffRecord.date}`
                    : canSignOff
                    ? 'Awaiting formal Test Manager or Admin sign-off.'
                    : 'Test Manager or Administrator role required to approve release sign-off.'}
                </p>
              </div>

              <button
                type="button"
                disabled={!canSignOff}
                onClick={handleToggleSignOff}
                title={canSignOff ? 'Approve or revoke release sign-off' : 'Test Manager or Admin role required'}
                className={signOffRecord ? ui.btnSuccess : ui.btnPrimary}
              >
                <Award className="h-4 w-4" />
                {signOffRecord ? 'Approved & Signed-Off' : 'Approve Release Sign-Off'}
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                QA &amp; Engineering Contributors
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {users.map(u => (
                  <div key={u.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-semibold text-slate-900 block">{u.name}</span>
                    <span className="text-indigo-600 font-mono text-[11px] block">{u.role}</span>
                    <span className="text-slate-500">{u.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. RTM AUDIT */}
        {selectedReport === 'rtm' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Bi-Directional Requirements Traceability Matrix
            </h3>
            <div className={ui.tableWrap}>
              <table className="w-full text-left text-xs">
                <thead className={ui.tableHead}>
                  <tr>
                    <th className="py-2.5 px-3">Req ID</th>
                    <th className="py-2.5 px-3">Requirement Title</th>
                    <th className="py-2.5 px-3">Module</th>
                    <th className="py-2.5 px-3">Verification Test Cases</th>
                    <th className="py-2.5 px-3">Outcome</th>
                    <th className="py-2.5 px-3">Open Defects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {requirements.map(r => {
                    const linkedTCs = testCases.filter(t => t.requirementId === r.id);
                    const linkedTcIds = new Set(linkedTCs.map(t => t.id));
                    const relatedExecs = executions.filter(e => linkedTcIds.has(e.testCaseId));
                    const linkedDefects = defects.filter(
                      d => d.requirementId === r.id && d.status !== 'VERIFIED_CLOSED'
                    );

                    return (
                      <tr key={r.id}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 whitespace-nowrap">
                          {r.code}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{r.title}</td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{r.module}</td>
                        <td className="py-2.5 px-3">
                          {linkedTCs.length > 0 ? (
                            <span className="font-mono text-indigo-700">
                              {linkedTCs.map(t => t.code).join(', ')}
                            </span>
                          ) : (
                            <span className="text-rose-600 italic">No test mapped</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {relatedExecs.length > 0 ? (
                            <StatusBadge
                              className={
                                relatedExecs.some(e => e.status === 'FAIL')
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }
                            >
                              {relatedExecs.some(e => e.status === 'FAIL') ? 'FAIL' : 'PASS'}
                            </StatusBadge>
                          ) : (
                            <span className="text-slate-400">Unexecuted</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {linkedDefects.length > 0 ? (
                            <span className="text-rose-700 font-semibold">
                              {linkedDefects.length} Open
                            </span>
                          ) : (
                            <span className="text-emerald-700">None</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. DEFECT ANALYSIS */}
        {selectedReport === 'defects' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Defect Analysis &amp; Resolution Summary
            </h3>
            <div className={ui.tableWrap}>
              <table className="w-full text-left text-xs">
                <thead className={ui.tableHead}>
                  <tr>
                    <th className="py-2.5 px-3">Defect ID</th>
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-3">Severity</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Assignee</th>
                    <th className="py-2.5 px-3">Resolution Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {defects.map(d => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 whitespace-nowrap">
                        {d.code}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{d.title}</td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">{d.severity}</td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">{d.priority}</td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">{d.status}</td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {d.assignedTo || 'Unassigned'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                        {d.resolutionSummary || 'Pending resolution'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. LEVEL-WISE SUMMARY */}
        {selectedReport === 'levelwise' && (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Level-Wise Testing Verification Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {levelStats.map(lvl => {
                return (
                  <div key={lvl.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <StatusBadge className={lvl.badge}>{lvl.label}</StatusBadge>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">{lvl.passRate}% Pass</span>
                    </div>
                    <p className="text-xs text-slate-600">{lvl.description}</p>
                    <div className="flex items-center justify-between text-xs text-slate-700 border-t border-slate-200 pt-2 tabular-nums">
                      <span>Total: {lvl.totalCount}</span>
                      <span className="text-emerald-700 font-semibold">{lvl.passedCount} Passed</span>
                      <span className="text-rose-700 font-semibold">{lvl.failedCount} Failed</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Saved Reports History (LocalStorage) */}
      <div className={`no-print ${ui.card} p-5 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Saved Report Snapshots ({reports.length})
            </h3>
            <p className="text-xs text-slate-500">
              Persisted in browser localStorage for audit history and quick re-export.
            </p>
          </div>
        </div>

        {reports.length > 0 ? (
          <div className={ui.tableWrap}>
            <table className="w-full text-left text-xs">
              <thead className={ui.tableHead}>
                <tr>
                  <th className="py-2 px-3">Report ID</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Pass Rate</th>
                  <th className="py-2 px-3">Coverage</th>
                  <th className="py-2 px-3">Open Bugs</th>
                  <th className="py-2 px-3">Saved By</th>
                  <th className="py-2 px-3">Saved At</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reports.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-semibold text-indigo-600 whitespace-nowrap">
                      {r.id}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {r.typeLabel}
                    </td>
                    <td className="py-2 px-3 tabular-nums">{r.metrics?.passRate ?? 0}%</td>
                    <td className="py-2 px-3 tabular-nums">{r.metrics?.coverageRate ?? 0}%</td>
                    <td className="py-2 px-3 tabular-nums">{r.metrics?.openDefects ?? 0}</td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{r.savedBy}</td>
                    <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                      {new Date(r.savedAt).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => exportCSV(r.type)}
                        className={ui.btnGhost}
                        title="Export CSV"
                      >
                        <Download className="h-3.5 w-3.5 text-emerald-600" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteReportSnapshot(r.id);
                          onShowToast?.(`Deleted report ${r.id}.`);
                        }}
                        className={ui.btnGhost}
                        title="Delete saved report"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="No saved reports yet"
            description="Click Save Report above to store a snapshot of your current metrics in localStorage."
          />
        )}
      </div>
    </div>
  );
}
