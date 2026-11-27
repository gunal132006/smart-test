import React, { useState, useEffect } from 'react';
import { DEFECT_SEVERITY } from '../types';
import { addDefect } from '../storage';
import { Modal, ui } from './ui';

export default function DefectFormModal({
  isOpen,
  onClose,
  prefillData,
  testCases = [],
  users = [],
  onDefectCreated,
}) {
  const developers = users.filter(u => u.role === 'DEVELOPER' || u.role === 'ADMIN');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [severity, setSeverity] = useState('MAJOR');
  const [priority, setPriority] = useState('P2');
  const [testCaseId, setTestCaseId] = useState('');
  const [requirementId, setRequirementId] = useState('');
  const [assignedTo, setAssignedTo] = useState(developers[0]?.name || 'Developer');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setTitle(prefillData?.title || '');
    setDescription(prefillData?.description || '');
    setStepsToReproduce(prefillData?.steps || '');
    setSeverity(prefillData?.severity || 'MAJOR');
    setPriority(prefillData?.priority || (prefillData?.severity === 'CRITICAL' ? 'P1' : 'P2'));
    setTestCaseId(prefillData?.testCaseId || '');
    setRequirementId(prefillData?.requirementId || '');
    setAssignedTo(prefillData?.assignedTo || developers[0]?.name || 'Developer');
    setErrors({});
  }, [isOpen, prefillData]);

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Defect title is required.';
    if (!description.trim()) nextErrors.description = 'Defect description is required.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const linkedTc = testCases.find(tc => tc.id === testCaseId);
    const created = addDefect({
      title: title.trim(),
      description: description.trim(),
      stepsToReproduce: stepsToReproduce.trim(),
      severity,
      priority,
      testCaseId: testCaseId || null,
      requirementId: requirementId || linkedTc?.requirementId || null,
      testCycleId: prefillData?.testCycleId || null,
      testLevel: prefillData?.testLevel || linkedTc?.testLevel || null,
      assignedTo,
      status: assignedTo ? 'ASSIGNED' : 'NEW',
    });

    onDefectCreated?.(created);
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={prefillData?.testCaseId ? 'Log Defect from Failed Execution' : 'Log Defect Report'}
      subtitle={
        prefillData?.testCaseId
          ? `Pre-populated from failed run of ${prefillData.testCaseId}. Submitting records both the FAIL execution and the defect.`
          : 'Create a tracked defect with severity, priority, and owner assignment.'
      }
      footer={
        <>
          <button type="button" onClick={onClose} className={ui.btnSecondary}>
            Cancel
          </button>
          <button type="submit" form="defect-form-modal" className={ui.btnDanger}>
            Submit Defect Report
          </button>
        </>
      }
    >
      <form id="defect-form-modal" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="defect-title" className={ui.label}>
            Defect Title / Summary *
          </label>
          <input
            id="defect-title"
            type="text"
            placeholder="Concise summary of the fault..."
            value={title}
            onChange={e => {
              setTitle(e.target.value);
              if (errors.title) setErrors(prev => ({ ...prev, title: '' }));
            }}
            className={ui.input}
          />
          {errors.title && <p className="text-xs text-rose-600 mt-1">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="defect-severity" className={ui.label}>
              Severity
            </label>
            <select
              id="defect-severity"
              value={severity}
              onChange={e => setSeverity(e.target.value)}
              className={`${ui.select} w-full`}
            >
              {Object.values(DEFECT_SEVERITY).map(s => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="defect-priority" className={ui.label}>
              Priority
            </label>
            <select
              id="defect-priority"
              value={priority}
              onChange={e => setPriority(e.target.value)}
              className={`${ui.select} w-full`}
            >
              <option value="P1">P1 - Immediate</option>
              <option value="P2">P2 - High</option>
              <option value="P3">P3 - Medium</option>
              <option value="P4">P4 - Low</option>
            </select>
          </div>

          <div>
            <label htmlFor="defect-assignee" className={ui.label}>
              Assign Developer
            </label>
            <select
              id="defect-assignee"
              value={assignedTo}
              onChange={e => setAssignedTo(e.target.value)}
              className={`${ui.select} w-full`}
            >
              <option value="">-- Unassigned --</option>
              {developers.map(dev => (
                <option key={dev.id} value={dev.name}>
                  {dev.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="defect-tc" className={ui.label}>
              Linked Test Case
            </label>
            <select
              id="defect-tc"
              value={testCaseId}
              onChange={e => setTestCaseId(e.target.value)}
              className={`${ui.select} w-full`}
            >
              <option value="">-- No Test Link --</option>
              {testCases.map(tc => (
                <option key={tc.id} value={tc.id}>
                  {tc.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="defect-description" className={ui.label}>
            Detailed Defect Description *
          </label>
          <textarea
            id="defect-description"
            rows={3}
            placeholder="Explain what happened vs. what was expected..."
            value={description}
            onChange={e => {
              setDescription(e.target.value);
              if (errors.description) setErrors(prev => ({ ...prev, description: '' }));
            }}
            className={ui.textarea}
          />
          {errors.description && <p className="text-xs text-rose-600 mt-1">{errors.description}</p>}
        </div>

        <div>
          <label htmlFor="defect-steps" className={ui.label}>
            Steps to Reproduce
          </label>
          <textarea
            id="defect-steps"
            rows={3}
            placeholder="1. Open page...\n2. Perform action...\n3. Observe failure..."
            value={stepsToReproduce}
            onChange={e => setStepsToReproduce(e.target.value)}
            className={`${ui.textarea} font-mono text-xs`}
          />
        </div>
      </form>
    </Modal>
  );
}
