import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  Edit,
  Trash2,
  FolderPlus,
  PlayCircle,
  GitCommit,
  RotateCcw
} from 'lucide-react';
import { TEST_LEVELS, TEST_PRIORITY } from '../types';
import { addTestCase, updateTestCase, deleteTestCase, addTestSuite } from '../storage';
import { PageHeader, StatusBadge, EmptyState, Modal, ConfirmDialog, ui } from './ui';

export default function TestCasesView({
  state,
  focusedTestCaseId,
  onClearFocus,
  onLaunchRunner,
  onShowToast,
}) {
  const { testCases, requirements, suites, currentUser } = state;

  const [search, setSearch] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedSuite, setSelectedSuite] = useState('ALL');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState(null);
  const [isSuiteModalOpen, setIsSuiteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Test Case Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [preconditions, setPreconditions] = useState('');
  const [expectedResult, setExpectedResult] = useState('');
  const [testLevel, setTestLevel] = useState('UNIT');
  const [priority, setPriority] = useState('HIGH');
  const [requirementId, setRequirementId] = useState('');
  const [suiteId, setSuiteId] = useState('');
  const [steps, setSteps] = useState([{ step: 1, action: '', expected: '' }]);
  const [tcErrors, setTcErrors] = useState({});

  // Suite Form State
  const [newSuiteName, setNewSuiteName] = useState('');
  const [newSuiteDesc, setNewSuiteDesc] = useState('');
  const [newSuiteLevel, setNewSuiteLevel] = useState('SYSTEM');
  const [suiteErrors, setSuiteErrors] = useState({});

  const canAuthor = ['TEST_MANAGER', 'TESTER', 'ADMIN'].includes(currentUser?.role);

  useEffect(() => {
    if (!focusedTestCaseId) return;
    const found = testCases.find(tc => tc.id === focusedTestCaseId);
    if (found) {
      openEditModal(found);
      onClearFocus?.();
    }
  }, [focusedTestCaseId, testCases, onClearFocus]);

  const hasFilters = search.trim() !== '' || selectedLevel !== 'ALL' || selectedSuite !== 'ALL';

  const filteredCases = testCases.filter(tc => {
    const q = search.toLowerCase();
    const matchesSearch =
      tc.title.toLowerCase().includes(q) ||
      tc.code.toLowerCase().includes(q) ||
      (tc.description || '').toLowerCase().includes(q);
    const matchesLevel = selectedLevel === 'ALL' || tc.testLevel === selectedLevel;
    const matchesSuite = selectedSuite === 'ALL' || tc.suiteId === selectedSuite;
    return matchesSearch && matchesLevel && matchesSuite;
  });

  function openCreateModal() {
    setEditingTestCase(null);
    setTitle('');
    setDescription('');
    setPreconditions('');
    setExpectedResult('');
    setTestLevel('UNIT');
    setPriority('HIGH');
    setRequirementId(requirements[0]?.id || '');
    setSuiteId(selectedSuite !== 'ALL' ? selectedSuite : suites[0]?.id || '');
    setSteps([{ step: 1, action: '', expected: '' }]);
    setTcErrors({});
    setIsEditorModalOpen(true);
  }

  function openEditModal(tc) {
    setEditingTestCase(tc);
    setTitle(tc.title);
    setDescription(tc.description || '');
    setPreconditions(tc.preconditions || '');
    setExpectedResult(tc.expectedResult || '');
    setTestLevel(tc.testLevel);
    setPriority(tc.priority);
    setRequirementId(tc.requirementId || '');
    setSuiteId(tc.suiteId || '');
    setSteps(
      tc.steps && tc.steps.length > 0
        ? tc.steps.map((s, idx) => ({ ...s, step: idx + 1 }))
        : [{ step: 1, action: '', expected: '' }]
    );
    setTcErrors({});
    setIsEditorModalOpen(true);
  }

  function handleSaveTestCase(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Test case title is required.';
    if (!expectedResult.trim()) nextErrors.expectedResult = 'Overall expected outcome is required.';
    const cleanSteps = steps.filter(s => s.action.trim() || s.expected.trim());
    if (cleanSteps.length === 0) {
      nextErrors.steps = 'Add at least one test step with an action and expected result.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setTcErrors(nextErrors);
      return;
    }

    const normalizedSteps = cleanSteps.map((s, idx) => ({
      step: idx + 1,
      action: s.action.trim(),
      expected: s.expected.trim(),
    }));

    if (editingTestCase) {
      updateTestCase(editingTestCase.id, {
        title: title.trim(),
        description: description.trim(),
        preconditions: preconditions.trim(),
        expectedResult: expectedResult.trim(),
        testLevel,
        priority,
        requirementId: requirementId || null,
        suiteId: suiteId || null,
        steps: normalizedSteps,
      });
      onShowToast?.(`Updated ${editingTestCase.code} (version incremented).`);
    } else {
      const created = addTestCase({
        title: title.trim(),
        description: description.trim(),
        preconditions: preconditions.trim(),
        expectedResult: expectedResult.trim(),
        testLevel,
        priority,
        requirementId: requirementId || null,
        suiteId: suiteId || null,
        steps: normalizedSteps,
      });
      onShowToast?.(`Created test case ${created.code}.`);
    }

    setIsEditorModalOpen(false);
  }

  function handleSaveSuite(e) {
    e.preventDefault();
    if (!newSuiteName.trim()) {
      setSuiteErrors({ name: 'Suite name is required.' });
      return;
    }
    const created = addTestSuite({
      name: newSuiteName.trim(),
      description: newSuiteDesc.trim() || 'Test suite collection',
      testLevel: newSuiteLevel,
      category: 'Functional',
    });
    setNewSuiteName('');
    setNewSuiteDesc('');
    setSuiteErrors({});
    setIsSuiteModalOpen(false);
    setSelectedSuite(created.id);
    onShowToast?.(`Created suite "${created.name}".`);
  }

  function handleStepChange(index, field, val) {
    setSteps(prev => prev.map((s, i) => (i === index ? { ...s, [field]: val } : s)));
    if (tcErrors.steps) setTcErrors(prev => ({ ...prev, steps: '' }));
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Design &amp; Suites"
        description="Organize versioned test cases into suites, link requirements, and launch runs."
        actions={
          <>
            <button
              type="button"
              disabled={!canAuthor}
              title={canAuthor ? 'Create a new test suite' : 'Test Manager, Tester, or Admin role required'}
              onClick={() => {
                setSuiteErrors({});
                setIsSuiteModalOpen(true);
              }}
              className={ui.btnSecondary}
            >
              <FolderPlus className="h-4 w-4 text-indigo-600" />
              New Suite
            </button>
            <button
              type="button"
              disabled={!canAuthor}
              title={canAuthor ? 'Author a new test case' : 'Test Manager, Tester, or Admin role required'}
              onClick={openCreateModal}
              className={ui.btnPrimary}
            >
              <Plus className="h-4 w-4" />
              New Test Case
            </button>
          </>
        }
      />

      {/* Suite Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedSuite('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
            selectedSuite === 'ALL'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Suites ({testCases.length})
        </button>
        {suites.map(s => {
          const count = testCases.filter(tc => tc.suiteId === s.id).length;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSuite(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                selectedSuite === s.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className={`${ui.card} p-3 flex flex-wrap items-center gap-2.5`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search test cases"
            placeholder="Search by test ID or title..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`${ui.input} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by test level"
          value={selectedLevel}
          onChange={e => setSelectedLevel(e.target.value)}
          className={ui.select}
        >
          <option value="ALL">All Testing Levels</option>
          {Object.values(TEST_LEVELS).map(l => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedLevel('ALL');
              setSelectedSuite('ALL');
            }}
            className={ui.btnGhost}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Test Case Table */}
      {filteredCases.length > 0 ? (
        <div className={ui.tableWrap}>
          <table className="w-full text-left text-sm">
            <thead className={ui.tableHead}>
              <tr>
                <th className="py-2.5 px-4 whitespace-nowrap">Test ID</th>
                <th className="py-2.5 px-4">Title</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Level</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Requirement</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Version</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCases.map(tc => {
                const lvl = TEST_LEVELS[tc.testLevel];
                const prio = TEST_PRIORITY[tc.priority];
                const req = requirements.find(r => r.id === tc.requirementId);
                return (
                  <tr key={tc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600 whitespace-nowrap">
                      {tc.code}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-slate-900">{tc.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {tc.steps?.length || 0} step{(tc.steps?.length || 0) !== 1 ? 's' : ''}
                        {tc.author ? ` • Author: ${tc.author}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge className={lvl?.badge}>{lvl?.shortLabel || tc.testLevel}</StatusBadge>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge className={prio?.badge}>{prio?.label || tc.priority}</StatusBadge>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {req ? (
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {req.code}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Unlinked</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600">
                        <GitCommit className="h-3.5 w-3.5 text-slate-400" />v{tc.version}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLaunchRunner(tc)}
                          title="Run test case in Level Execution"
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium transition-colors"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          Run
                        </button>
                        <button
                          type="button"
                          disabled={!canAuthor}
                          onClick={() => openEditModal(tc)}
                          title={canAuthor ? 'Edit test case' : 'Authoring role required'}
                          aria-label={`Edit ${tc.code}`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canAuthor}
                          onClick={() => setDeleteTarget(tc)}
                          title={canAuthor ? 'Delete test case' : 'Authoring role required'}
                          aria-label={`Delete ${tc.code}`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={CheckSquare}
          title="No test cases found"
          description="No test cases match the selected suite or filters."
          action={
            canAuthor ? (
              <button type="button" onClick={openCreateModal} className={ui.btnPrimary}>
                <Plus className="h-4 w-4" />
                Create Test Case
              </button>
            ) : null
          }
        />
      )}

      {/* Test Case Create / Edit Modal */}
      <Modal
        isOpen={isEditorModalOpen}
        onClose={() => setIsEditorModalOpen(false)}
        title={
          editingTestCase
            ? `Edit ${editingTestCase.code} (v${editingTestCase.version} -> auto-increment)`
            : 'Author New Test Case'
        }
        subtitle="Define test details, preconditions, and numbered action/expected-result pairs."
        maxWidth="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setIsEditorModalOpen(false)} className={ui.btnSecondary}>
              Cancel
            </button>
            <button type="submit" form="testcase-form" className={ui.btnPrimary}>
              {editingTestCase ? 'Save & Increment Version' : 'Save Test Case'}
            </button>
          </>
        }
      >
        <form id="testcase-form" onSubmit={handleSaveTestCase} noValidate className="space-y-5">
          {/* Section 1: Details */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              1. Test Details &amp; Traceability
            </legend>

            <div>
              <label htmlFor="tc-title" className={ui.label}>
                Test Case Title *
              </label>
              <input
                id="tc-title"
                type="text"
                placeholder="e.g. Verify valid JWT token generation on login"
                value={title}
                onChange={e => {
                  setTitle(e.target.value);
                  if (tcErrors.title) setTcErrors(prev => ({ ...prev, title: '' }));
                }}
                className={ui.input}
              />
              {tcErrors.title && <p className="text-xs text-rose-600 mt-1">{tcErrors.title}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tc-level" className={ui.label}>
                  Testing Level
                </label>
                <select
                  id="tc-level"
                  value={testLevel}
                  onChange={e => setTestLevel(e.target.value)}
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
                <label htmlFor="tc-priority" className={ui.label}>
                  Priority
                </label>
                <select
                  id="tc-priority"
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                  className={`${ui.select} w-full`}
                >
                  {Object.values(TEST_PRIORITY).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tc-req" className={ui.label}>
                  Linked Requirement
                </label>
                <select
                  id="tc-req"
                  value={requirementId}
                  onChange={e => setRequirementId(e.target.value)}
                  className={`${ui.select} w-full`}
                >
                  <option value="">-- Unlinked --</option>
                  {requirements.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.code}: {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tc-suite" className={ui.label}>
                  Test Suite
                </label>
                <select
                  id="tc-suite"
                  value={suiteId}
                  onChange={e => setSuiteId(e.target.value)}
                  className={`${ui.select} w-full`}
                >
                  <option value="">-- Unassigned --</option>
                  {suites.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="tc-desc" className={ui.label}>
                Description
              </label>
              <input
                id="tc-desc"
                type="text"
                placeholder="Brief objective of this verification case..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className={ui.input}
              />
            </div>
          </fieldset>

          {/* Section 2: Preconditions & Expected Outcome */}
          <fieldset className="space-y-3 pt-3 border-t border-slate-200">
            <legend className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              2. Preconditions &amp; Overall Expected Result
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tc-pre" className={ui.label}>
                  Preconditions
                </label>
                <textarea
                  id="tc-pre"
                  rows={2}
                  placeholder="Required test data, user session, or environment state..."
                  value={preconditions}
                  onChange={e => setPreconditions(e.target.value)}
                  className={ui.textarea}
                />
              </div>
              <div>
                <label htmlFor="tc-expected" className={ui.label}>
                  Expected Overall Result *
                </label>
                <textarea
                  id="tc-expected"
                  rows={2}
                  placeholder="Final verification criteria for PASS..."
                  value={expectedResult}
                  onChange={e => {
                    setExpectedResult(e.target.value);
                    if (tcErrors.expectedResult) setTcErrors(prev => ({ ...prev, expectedResult: '' }));
                  }}
                  className={ui.textarea}
                />
                {tcErrors.expectedResult && (
                  <p className="text-xs text-rose-600 mt-1">{tcErrors.expectedResult}</p>
                )}
              </div>
            </div>
          </fieldset>

          {/* Section 3: Numbered Steps */}
          <fieldset className="space-y-2.5 pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <legend className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                3. Numbered Test Steps *
              </legend>
              <button
                type="button"
                onClick={() =>
                  setSteps(prev => [...prev, { step: prev.length + 1, action: '', expected: '' }])
                }
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                + Add Step
              </button>
            </div>

            {tcErrors.steps && <p className="text-xs text-rose-600">{tcErrors.steps}</p>}

            <div className="space-y-2">
              {steps.map((s, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5"
                >
                  <span className="h-6 w-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-1">
                    {idx + 1}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                        Action
                      </label>
                      <input
                        type="text"
                        placeholder="Tester action..."
                        value={s.action}
                        onChange={e => handleStepChange(idx, 'action', e.target.value)}
                        className={ui.input}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                        Expected Result
                      </label>
                      <input
                        type="text"
                        placeholder="Expected system response..."
                        value={s.expected}
                        onChange={e => handleStepChange(idx, 'expected', e.target.value)}
                        className={ui.input}
                      />
                    </div>
                  </div>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSteps(prev => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove step ${idx + 1}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 mt-5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Suite Creation Modal */}
      <Modal
        isOpen={isSuiteModalOpen}
        onClose={() => setIsSuiteModalOpen(false)}
        title="Create Test Suite"
        maxWidth="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setIsSuiteModalOpen(false)} className={ui.btnSecondary}>
              Cancel
            </button>
            <button type="submit" form="suite-form" className={ui.btnPrimary}>
              Create Suite
            </button>
          </>
        }
      >
        <form id="suite-form" onSubmit={handleSaveSuite} noValidate className="space-y-4">
          <div>
            <label htmlFor="suite-name" className={ui.label}>
              Suite Name *
            </label>
            <input
              id="suite-name"
              type="text"
              placeholder="e.g. Payment Gateway Regression"
              value={newSuiteName}
              onChange={e => {
                setNewSuiteName(e.target.value);
                if (suiteErrors.name) setSuiteErrors({});
              }}
              className={ui.input}
            />
            {suiteErrors.name && <p className="text-xs text-rose-600 mt-1">{suiteErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="suite-level" className={ui.label}>
              Primary Testing Level
            </label>
            <select
              id="suite-level"
              value={newSuiteLevel}
              onChange={e => setNewSuiteLevel(e.target.value)}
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
            <label htmlFor="suite-desc" className={ui.label}>
              Description
            </label>
            <textarea
              id="suite-desc"
              rows={2}
              placeholder="Purpose of this suite..."
              value={newSuiteDesc}
              onChange={e => setNewSuiteDesc(e.target.value)}
              className={ui.textarea}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTestCase(deleteTarget.id);
            onShowToast?.(`Deleted test case ${deleteTarget.code}.`);
          }
        }}
        title={`Delete ${deleteTarget?.code}?`}
        description={`This removes "${deleteTarget?.title}" from the test repository. Existing execution history records will remain for audit traceability.`}
        confirmLabel="Delete Test Case"
        danger
      />
    </div>
  );
}
