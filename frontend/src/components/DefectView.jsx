import React, { useState, useEffect } from 'react';
import {
  Bug,
  Plus,
  Search,
  CheckCircle2,
  User,
  PlayCircle,
  Kanban,
  List,
  RotateCcw
} from 'lucide-react';
import { DEFECT_SEVERITY, DEFECT_PRIORITY, DEFECT_STATUS } from '../types';
import { updateDefect } from '../storage';
import { PageHeader, StatusBadge, EmptyState, Modal, ui } from './ui';

export default function DefectView({
  state,
  focusedDefectId,
  onClearFocus,
  onLaunchRetest,
  onOpenCreateModal,
  onShowToast,
}) {
  const { defects, testCases, requirements, users, currentUser } = state;

  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'table'
  const [search, setSearch] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [activeDefectId, setActiveDefectId] = useState(null);
  const [fixNote, setFixNote] = useState('');
  const [assigneePick, setAssigneePick] = useState('');

  const role = currentUser?.role;
  const canTriage = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(role);
  const canDevFix = ['DEVELOPER', 'ADMIN'].includes(role);
  const canVerifyClose = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(role);

  const developers = users.filter(u => u.role === 'DEVELOPER' || u.role === 'ADMIN');

  // Always derive active defect from latest state so role/status updates reflect immediately
  const activeDefect = defects.find(d => d.id === activeDefectId) || null;

  useEffect(() => {
    if (!focusedDefectId) return;
    const found = defects.find(d => d.id === focusedDefectId);
    if (found) {
      setActiveDefectId(found.id);
      setAssigneePick(found.assignedTo || developers[0]?.name || '');
      onClearFocus?.();
    }
  }, [focusedDefectId, defects, onClearFocus]);

  const hasFilters =
    search.trim() !== '' || selectedSeverity !== 'ALL' || selectedStatus !== 'ALL';

  const filteredDefects = defects.filter(d => {
    const q = search.toLowerCase();
    const matchesSearch =
      d.title.toLowerCase().includes(q) ||
      d.code.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q) ||
      (d.assignedTo || '').toLowerCase().includes(q);
    const matchesSev = selectedSeverity === 'ALL' || d.severity === selectedSeverity;
    const matchesStat = selectedStatus === 'ALL' || d.status === selectedStatus;
    return matchesSearch && matchesSev && matchesStat;
  });

  function clearFilters() {
    setSearch('');
    setSelectedSeverity('ALL');
    setSelectedStatus('ALL');
  }

  function openDefectDetail(d) {
    setActiveDefectId(d.id);
    setFixNote(d.resolutionSummary || '');
    setAssigneePick(d.assignedTo || developers[0]?.name || '');
  }

  function handleStatusTransition(defectId, newStatus, extra = {}) {
    const updates = { status: newStatus, ...extra };
    if (fixNote.trim() && (newStatus === 'FIXED' || newStatus === 'IN_PROGRESS')) {
      updates.resolutionSummary = fixNote.trim();
    }
    updateDefect(defectId, updates);
    onShowToast?.(`Updated defect status to ${DEFECT_STATUS[newStatus]?.label || newStatus}.`);
    if (newStatus === 'FIXED') {
      setFixNote('');
    }
  }

  const kanbanColumns = [
    { id: 'NEW_OR_ASSIGNED', label: 'New & Assigned', statuses: ['NEW', 'ASSIGNED'], accent: 'border-t-sky-500' },
    { id: 'IN_PROGRESS', label: 'In Progress', statuses: ['IN_PROGRESS', 'REOPENED'], accent: 'border-t-blue-500' },
    { id: 'FIXED_RETEST', label: 'Fixed / Retest', statuses: ['FIXED', 'RETEST'], accent: 'border-t-teal-500' },
    { id: 'CLOSED', label: 'Verified & Closed', statuses: ['VERIFIED_CLOSED'], accent: 'border-t-emerald-500' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Defect Tracking &amp; Lifecycle"
        description="Triage faults, assign developers, record resolution notes, and verify fixes."
        actions={
          <>
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                aria-label="Kanban view"
                title="Kanban Board View"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Kanban className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                title="Table View"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            <button type="button" onClick={onOpenCreateModal} className={ui.btnPrimary}>
              <Plus className="h-4 w-4" />
              Log Defect
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className={`${ui.card} p-3 flex flex-wrap items-center gap-2.5`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search defects"
            placeholder="Search by ID, title, or assignee..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`${ui.input} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by severity"
          value={selectedSeverity}
          onChange={e => setSelectedSeverity(e.target.value)}
          className={ui.select}
        >
          <option value="ALL">All Severities</option>
          {Object.values(DEFECT_SEVERITY).map(s => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={selectedStatus}
          onChange={e => setSelectedStatus(e.target.value)}
          className={ui.select}
        >
          <option value="ALL">All Statuses</option>
          {Object.values(DEFECT_STATUS).map(st => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button type="button" onClick={clearFilters} className={ui.btnGhost}>
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-0">
            {kanbanColumns.map(col => {
              const colDefects = filteredDefects.filter(d => col.statuses.includes(d.status));
              return (
                <div
                  key={col.id}
                  className={`rounded-xl bg-slate-100/80 border border-slate-200 border-t-4 ${col.accent} p-3 flex flex-col min-h-[380px]`}
                >
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      {col.label}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700 tabular-nums">
                      {colDefects.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colDefects.map(d => {
                      const sev = DEFECT_SEVERITY[d.severity];
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => openDefectDetail(d)}
                          className="w-full text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-indigo-600">
                              {d.code}
                            </span>
                            <StatusBadge className={sev?.badge}>{sev?.shortLabel}</StatusBadge>
                          </div>

                          <div className="text-xs font-medium text-slate-900 line-clamp-2 leading-snug">
                            {d.title}
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
                            <span className="flex items-center gap-1 truncate max-w-[140px]">
                              <User className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate">{d.assignedTo || 'Unassigned'}</span>
                            </span>
                            <span className="font-mono font-semibold text-slate-700">{d.priority}</span>
                          </div>

                          {d.retestPending && (
                            <div className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-[11px] text-teal-700 font-medium text-center">
                              Ready for QA Retest
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {colDefects.length === 0 && (
                      <div className="h-28 flex items-center justify-center text-slate-400 text-xs italic">
                        No defects in this stage
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TABLE VIEW */}
      {viewMode === 'table' &&
        (filteredDefects.length > 0 ? (
          <div className={ui.tableWrap}>
            <table className="w-full text-left text-sm">
              <thead className={ui.tableHead}>
                <tr>
                  <th className="py-2.5 px-4 whitespace-nowrap">Defect ID</th>
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Severity</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Assignee</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredDefects.map(d => {
                  const sev = DEFECT_SEVERITY[d.severity];
                  const prio = DEFECT_PRIORITY[d.priority];
                  const st = DEFECT_STATUS[d.status];

                  return (
                    <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600 whitespace-nowrap">
                        {d.code}
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-medium text-slate-900">{d.title}</div>
                        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{d.description}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge className={sev?.badge}>{sev?.label}</StatusBadge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge className={prio?.badge}>{d.priority}</StatusBadge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge className={st?.badge}>{st?.label}</StatusBadge>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {d.assignedTo || 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDefectDetail(d)}
                          className={ui.btnSecondary}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Bug}
            title="No matching defects"
            description="Adjust your search or filters, or log a new defect."
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className={ui.btnSecondary}>
                  Clear filters
                </button>
              ) : null
            }
          />
        ))}

      {/* DEFECT DETAIL & LIFECYCLE MODAL */}
      <Modal
        isOpen={Boolean(activeDefect)}
        onClose={() => setActiveDefectId(null)}
        title={activeDefect ? `${activeDefect.code}: ${activeDefect.title}` : ''}
        subtitle={
          activeDefect
            ? `Reported by ${activeDefect.reportedBy} • ${new Date(activeDefect.createdAt).toLocaleDateString()}`
            : ''
        }
        footer={
          activeDefect && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div>
                {activeDefect.testCaseId && (
                  <button
                    type="button"
                    onClick={() => {
                      const tc = testCases.find(t => t.id === activeDefect.testCaseId);
                      if (tc) {
                        setActiveDefectId(null);
                        onLaunchRetest(tc);
                      }
                    }}
                    className={ui.btnSecondary}
                  >
                    <PlayCircle className="h-4 w-4 text-indigo-600" />
                    Launch Retest
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeDefect.status === 'NEW' && canTriage && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusTransition(activeDefect.id, 'ASSIGNED', {
                        assignedTo: assigneePick || developers[0]?.name,
                      })
                    }
                    className={ui.btnPrimary}
                  >
                    Assign to Developer
                  </button>
                )}

                {(activeDefect.status === 'ASSIGNED' || activeDefect.status === 'REOPENED') &&
                  canDevFix && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(activeDefect.id, 'IN_PROGRESS')}
                      className={ui.btnPrimary}
                    >
                      Start Work (In Progress)
                    </button>
                  )}

                {(activeDefect.status === 'ASSIGNED' ||
                  activeDefect.status === 'IN_PROGRESS' ||
                  activeDefect.status === 'REOPENED') &&
                  canDevFix && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(activeDefect.id, 'FIXED')}
                      className={ui.btnSuccess}
                    >
                      Mark Fixed (Ready for Retest)
                    </button>
                  )}

                {(activeDefect.status === 'FIXED' || activeDefect.status === 'RETEST') &&
                  canVerifyClose && (
                    <>
                      {activeDefect.status === 'FIXED' && (
                        <button
                          type="button"
                          onClick={() => handleStatusTransition(activeDefect.id, 'RETEST')}
                          className={ui.btnSecondary}
                        >
                          Mark Retesting
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleStatusTransition(activeDefect.id, 'VERIFIED_CLOSED')}
                        className={ui.btnSuccess}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Verify &amp; Close
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusTransition(activeDefect.id, 'REOPENED')}
                        className={ui.btnDanger}
                      >
                        Reopen
                      </button>
                    </>
                  )}

                {activeDefect.status === 'VERIFIED_CLOSED' && canVerifyClose && (
                  <button
                    type="button"
                    onClick={() => handleStatusTransition(activeDefect.id, 'REOPENED')}
                    className={ui.btnSecondary}
                  >
                    Reopen Defect
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {activeDefect && (() => {
          const linkedTc = testCases.find(t => t.id === activeDefect.testCaseId);
          const linkedReq = requirements.find(r => r.id === activeDefect.requirementId);
          const sev = DEFECT_SEVERITY[activeDefect.severity];
          const st = DEFECT_STATUS[activeDefect.status];

          return (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge className={sev?.badge}>{sev?.label}</StatusBadge>
                <StatusBadge className={DEFECT_PRIORITY[activeDefect.priority]?.badge}>
                  {activeDefect.priority}
                </StatusBadge>
                <StatusBadge className={st?.badge}>{st?.label}</StatusBadge>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Description
                </h4>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 whitespace-pre-line text-xs leading-relaxed">
                  {activeDefect.description}
                </div>
              </div>

              {activeDefect.stepsToReproduce && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Steps to Reproduce
                  </h4>
                  <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-mono text-xs whitespace-pre-wrap">
                    {activeDefect.stepsToReproduce}
                  </pre>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Assignee</span>
                  <span className="font-semibold text-slate-900 truncate block">
                    {activeDefect.assignedTo || 'Unassigned'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Reporter</span>
                  <span className="font-semibold text-slate-900 truncate block">
                    {activeDefect.reportedBy}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Linked Test</span>
                  <span className="font-mono font-semibold text-indigo-600 block">
                    {linkedTc?.code || activeDefect.testCaseId || 'N/A'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Linked Req</span>
                  <span className="font-mono font-semibold text-indigo-600 block">
                    {linkedReq?.code || activeDefect.requirementId || 'N/A'}
                  </span>
                </div>
              </div>

              {activeDefect.status === 'NEW' && canTriage && (
                <div>
                  <label htmlFor="assign-dev" className={ui.label}>
                    Assign Developer
                  </label>
                  <select
                    id="assign-dev"
                    value={assigneePick}
                    onChange={e => setAssigneePick(e.target.value)}
                    className={`${ui.select} w-full`}
                  >
                    {developers.map(dev => (
                      <option key={dev.id} value={dev.name}>
                        {dev.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeDefect.resolutionSummary && (
                <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs">
                  <span className="font-semibold text-teal-800 block mb-0.5">
                    Developer Resolution Summary
                  </span>
                  <p className="text-teal-900">{activeDefect.resolutionSummary}</p>
                </div>
              )}

              {(activeDefect.status === 'ASSIGNED' ||
                activeDefect.status === 'IN_PROGRESS' ||
                activeDefect.status === 'REOPENED') && (
                <div>
                  <label htmlFor="dev-fix-note" className={ui.label}>
                    Developer Resolution &amp; Fix Notes
                  </label>
                  <textarea
                    id="dev-fix-note"
                    rows={2}
                    disabled={!canDevFix}
                    placeholder={
                      canDevFix
                        ? 'Describe root cause and code fix before marking FIXED...'
                        : 'Only Developer or Admin roles can submit code fix notes.'
                    }
                    value={fixNote}
                    onChange={e => setFixNote(e.target.value)}
                    className={ui.textarea}
                  />
                </div>
              )}

              {/* Role Guidance Note */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Active Role: <span className="font-semibold text-slate-900">{currentUser?.name}</span> (
                {currentUser?.role}).{' '}
                {activeDefect.status === 'ASSIGNED' ||
                activeDefect.status === 'IN_PROGRESS' ||
                activeDefect.status === 'REOPENED'
                  ? canDevFix
                    ? 'You can move this defect to In Progress or Fixed.'
                    : 'Switch to Developer or Admin to submit fix notes and mark Fixed.'
                  : activeDefect.status === 'FIXED' || activeDefect.status === 'RETEST'
                  ? canVerifyClose
                    ? 'You can retest and Verify & Close or Reopen this defect.'
                    : 'Switch to QA Tester, Test Manager, or Admin to verify and close.'
                  : ''}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
