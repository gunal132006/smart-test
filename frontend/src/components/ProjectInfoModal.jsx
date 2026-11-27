import React from 'react';
import { Users, Layers } from 'lucide-react';
import { Modal, ui } from './ui';

export default function ProjectInfoModal({ isOpen, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="SmartTest: Software Testing & Defect Management"
      subtitle="Unified QA workspace for requirements traceability, level-wise execution, defect lifecycle, and release reporting"
      footer={
        <button type="button" onClick={onClose} className={ui.btnPrimary}>
          Close
        </button>
      }
    >
      <div className="space-y-5 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
            <Users className="h-3.5 w-3.5 text-indigo-600" />
            Workspace Roles &amp; Team
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block">System Admin</span>
              <span className="text-indigo-600 font-medium">System Administrator &amp; Governance</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block">Test Manager</span>
              <span className="text-indigo-600 font-medium">QA Lead &amp; Release Sign-Off</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block">QA Tester</span>
              <span className="text-indigo-600 font-medium">Test Design &amp; Execution</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block">Developer</span>
              <span className="text-indigo-600 font-medium">Defect Triage &amp; Code Fixes</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
            <Layers className="h-3.5 w-3.5 text-emerald-600" />
            Core Platform Modules
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-0.5">1. Test Case Management &amp; RTM</span>
              <p className="text-slate-600">
                Author versioned test cases, organize suites, and maintain bi-directional requirement traceability.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-0.5">2. Level-Wise Execution</span>
              <p className="text-slate-600">
                Plan Unit, Integration, System, and UAT cycles, run tests with a timer, and auto-log defects on failure.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-0.5">3. Defect Lifecycle Management</span>
              <p className="text-slate-600">
                Track defects from New through Assigned, In Progress, Fixed, Retest, and Verified Closed.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-0.5">4. Analytics &amp; Release Sign-Off</span>
              <p className="text-slate-600">
                Monitor live pass rates, defect density, ML risk prediction, and export CSV/PDF audit reports.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
