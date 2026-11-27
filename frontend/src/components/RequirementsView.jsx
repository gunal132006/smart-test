import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  PlayCircle,
  RotateCcw,
  ShieldAlert
} from 'lucide-react';
import { addRequirement } from '../storage';
import { TEST_PRIORITY } from '../types';
import { PageHeader, StatusBadge, EmptyState, Modal, ui } from './ui';

export default function RequirementsView({
  state,
  onOpenTestCase,
  onLaunchRunner,
  onShowToast,
}) {
  const { requirements, testCases, defects, currentUser } = state;
  const [search, setSearch] = useState('');
  const [selectedModule, setSelectedModule] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeReqDetails, setActiveReqDetails] = useState(null);

  // New Requirement Form State
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState('Test Management');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState('HIGH');
  const [formErrors, setFormErrors] = useState({});

  const canManageReqs = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(currentUser?.role);
  const modules = ['ALL', ...new Set(requirements.map(r => r.module))];
  const priorities = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

  const hasActiveFilters = search.trim() !== '' || selectedModule !== 'ALL' || selectedPriority !== 'ALL';

  const filteredRequirements = requirements.filter(req => {
    const q = search.toLowerCase();
    const matchesSearch =
      req.title.toLowerCase().includes(q) ||
      req.code.toLowerCase().includes(q) ||
      req.description.toLowerCase().includes(q);
    const matchesModule = selectedModule === 'ALL' || req.module === selectedModule;
    const matchesPriority = selectedPriority === 'ALL' || req.priority === selectedPriority;
    return matchesSearch && matchesModule && matchesPriority;
  });

  function clearFilters() {
    setSearch('');
    setSelectedModule('ALL');
    setSelectedPriority('ALL');
  }

  function handleCreateRequirement(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!newTitle.trim()) nextErrors.title = 'Requirement title is required.';
    if (!newModule.trim()) nextErrors.module = 'Module name is required.';
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    const created = addRequirement({
      title: newTitle.trim(),
      module: newModule.trim(),
      description: newDesc.trim() || 'Business requirement pending detailed specification.',
      priority: newPriority,
    });
    setNewTitle('');
    setNewDesc('');
    setFormErrors({});
    setIsAddModalOpen(false);
    onShowToast?.(`Added requirement ${created.code}.`);
  }

  const coveredCount = requirements.filter(r =>
    testCases.some(tc => tc.requirementId === r.id)
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Requirements &amp; Traceability Matrix"
        description={`Bi-directional coverage tracking across ${requirements.length} requirements (${coveredCount} covered).`}
        actions={
          <button
            type="button"
            disabled={!canManageReqs}
            title={canManageReqs ? 'Add a new software requirement' : 'Test Manager, Tester, or Admin role required'}
            onClick={() => {
              setFormErrors({});
              setIsAddModalOpen(true);
            }}
            className={ui.btnPrimary}
          >
            <Plus className="h-4 w-4" />
            Add Requirement
          </button>
        }
      />

      {/* Compact Filter Toolbar */}
      <div className={`${ui.card} p-3 flex flex-wrap items-center gap-2.5`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search requirements"
            placeholder="Search by ID, title, or description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`${ui.input} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by module"
          value={selectedModule}
          onChange={e => setSelectedModule(e.target.value)}
          className={ui.select}
        >
          {modules.map(m => (
            <option key={m} value={m}>
              {m === 'ALL' ? 'All Modules' : m}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={selectedPriority}
          onChange={e => setSelectedPriority(e.target.value)}
          className={ui.select}
        >
          {priorities.map(p => (
            <option key={p} value={p}>
              {p === 'ALL' ? 'All Priorities' : p}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} className={ui.btnGhost}>
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* RTM Table */}
      {filteredRequirements.length > 0 ? (
        <div className={ui.tableWrap}>
          <table className="w-full text-left text-sm">
            <thead className={ui.tableHead}>
              <tr>
                <th className="py-2.5 px-4 whitespace-nowrap">Req ID</th>
                <th className="py-2.5 px-4">Requirement</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Module</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                <th className="py-2.5 px-4">Linked Test Cases</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Coverage</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRequirements.map(req => {
                const linkedTCs = testCases.filter(tc => tc.requirementId === req.id);
                const isCovered = linkedTCs.length > 0;
                const openReqDefects = defects.filter(
                  d => d.requirementId === req.id && d.status !== 'VERIFIED_CLOSED'
                );

                return (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600 whitespace-nowrap">
                      {req.code}
                    </td>
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-medium text-slate-900">{req.title}</div>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{req.description}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                        {req.module}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge className={TEST_PRIORITY[req.priority]?.badge || 'bg-slate-100 text-slate-600 border-slate-200'}>
                        {req.priority}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-4">
                      {linkedTCs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {linkedTCs.map(tc => (
                            <button
                              key={tc.id}
                              type="button"
                              onClick={() => onOpenTestCase(tc.id)}
                              title={`Open ${tc.code}: ${tc.title}`}
                              className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-mono text-xs font-medium transition-colors whitespace-nowrap"
                            >
                              {tc.code}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">None linked</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {isCovered ? (
                          <StatusBadge
                            icon={CheckCircle2}
                            className="bg-emerald-50 text-emerald-700 border-emerald-200"
                          >
                            Covered ({linkedTCs.length})
                          </StatusBadge>
                        ) : (
                          <StatusBadge
                            icon={XCircle}
                            className="bg-rose-50 text-rose-700 border-rose-200"
                          >
                            Uncovered
                          </StatusBadge>
                        )}
                        {openReqDefects.length > 0 && (
                          <StatusBadge
                            icon={ShieldAlert}
                            className="bg-amber-50 text-amber-800 border-amber-200"
                          >
                            {openReqDefects.length} Bug
                          </StatusBadge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveReqDetails(req)}
                        className={ui.btnGhost}
                      >
                        Inspect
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
          icon={Layers}
          title="No matching requirements"
          description="Adjust your search or filters, or add a new requirement to start tracking coverage."
          action={
            hasActiveFilters ? (
              <button type="button" onClick={clearFilters} className={ui.btnSecondary}>
                Clear filters
              </button>
            ) : null
          }
        />
      )}

      {/* Requirement Details Modal */}
      <Modal
        isOpen={Boolean(activeReqDetails)}
        onClose={() => setActiveReqDetails(null)}
        title={activeReqDetails ? `${activeReqDetails.code}: ${activeReqDetails.title}` : ''}
        subtitle={activeReqDetails ? `Module: ${activeReqDetails.module} • Priority: ${activeReqDetails.priority}` : ''}
        footer={
          <button type="button" onClick={() => setActiveReqDetails(null)} className={ui.btnSecondary}>
            Close
          </button>
        }
      >
        {activeReqDetails && (() => {
          const linkedTCs = testCases.filter(tc => tc.requirementId === activeReqDetails.id);
          return (
            <div className="space-y-4 text-sm">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                {activeReqDetails.description}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Linked Test Cases ({linkedTCs.length})
                </h3>
                {linkedTCs.length > 0 ? (
                  <div className="space-y-2">
                    {linkedTCs.map(tc => (
                      <div
                        key={tc.id}
                        className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-indigo-600">{tc.code}</span>
                            <span className="text-xs text-slate-500">{tc.testLevel}</span>
                          </div>
                          <div className="text-sm font-medium text-slate-900 truncate">{tc.title}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveReqDetails(null);
                              onOpenTestCase(tc.id);
                            }}
                            className={ui.btnGhost}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveReqDetails(null);
                              onLaunchRunner(tc);
                            }}
                            className={ui.btnPrimary}
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Run
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-3">
                    No test cases linked yet. Author a test case in Test Design and link it to {activeReqDetails.code}.
                  </p>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Add Requirement Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Software Requirement"
        subtitle="Define a business or functional requirement for RTM traceability."
        maxWidth="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setIsAddModalOpen(false)} className={ui.btnSecondary}>
              Cancel
            </button>
            <button type="submit" form="add-req-form" className={ui.btnPrimary}>
              Save Requirement
            </button>
          </>
        }
      >
        <form id="add-req-form" onSubmit={handleCreateRequirement} noValidate className="space-y-4">
          <div>
            <label htmlFor="req-title" className={ui.label}>
              Requirement Title *
            </label>
            <input
              id="req-title"
              type="text"
              placeholder="e.g. Support OAuth2 SSO Login Flow"
              value={newTitle}
              onChange={e => {
                setNewTitle(e.target.value);
                if (formErrors.title) setFormErrors(prev => ({ ...prev, title: '' }));
              }}
              className={ui.input}
            />
            {formErrors.title && <p className="text-xs text-rose-600 mt-1">{formErrors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="req-module" className={ui.label}>
                Target Module *
              </label>
              <input
                id="req-module"
                type="text"
                value={newModule}
                onChange={e => {
                  setNewModule(e.target.value);
                  if (formErrors.module) setFormErrors(prev => ({ ...prev, module: '' }));
                }}
                className={ui.input}
              />
              {formErrors.module && <p className="text-xs text-rose-600 mt-1">{formErrors.module}</p>}
            </div>

            <div>
              <label htmlFor="req-priority" className={ui.label}>
                Priority
              </label>
              <select
                id="req-priority"
                value={newPriority}
                onChange={e => setNewPriority(e.target.value)}
                className={`${ui.select} w-full`}
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-desc" className={ui.label}>
              Acceptance Description
            </label>
            <textarea
              id="req-desc"
              rows={3}
              placeholder="Describe functional scope and verification criteria..."
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              className={ui.textarea}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
