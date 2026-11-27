import React, { useState, useEffect } from 'react';
import {
  Users,
  Lock,
  History,
  RotateCcw,
  CheckCircle2,
  Server,
  RefreshCw
} from 'lucide-react';
import { ROLES } from '../types';
import { resetDatabase } from '../storage';
import { checkBackendHealth, BACKEND_BASE_URL } from '../api';
import { PageHeader, StatusBadge, ConfirmDialog, ui } from './ui';

export default function AdminView({ state, onShowToast }) {
  const { users, logs, currentUser } = state;
  const [backendHealth, setBackendHealth] = useState({
    connected: false,
    checking: true,
    message: 'Checking REST API availability...',
  });
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN';

  async function refreshHealth() {
    setBackendHealth(prev => ({ ...prev, checking: true }));
    const res = await checkBackendHealth();
    setBackendHealth({
      connected: res.connected,
      checking: false,
      message: res.connected
        ? `REST API Online at ${BACKEND_BASE_URL} (${res.data?.database || 'Relational'} Store)`
        : 'Backend API unreachable — operating in Local Browser Storage fallback mode',
    });
  }

  useEffect(() => {
    refreshHealth();
  }, []);

  const rolePermissions = [
    { module: 'Requirements & RTM Authoring', manager: true, tester: true, dev: false, admin: true },
    { module: 'Test Case Authoring & Versioning', manager: true, tester: true, dev: false, admin: true },
    { module: 'Test Cycle Level Planning', manager: true, tester: false, dev: false, admin: true },
    { module: 'Test Execution & Result Recording', manager: true, tester: true, dev: false, admin: true },
    { module: 'Defect Logging (Auto & Manual)', manager: true, tester: true, dev: true, admin: true },
    { module: 'Defect Fix & Resolution Notes', manager: false, tester: false, dev: true, admin: true },
    { module: 'Defect Retest & Verification Close', manager: true, tester: true, dev: false, admin: true },
    { module: 'Release Quality Gate Sign-Off', manager: true, tester: false, dev: false, admin: true },
    { module: 'System Admin & Database Reset', manager: false, tester: false, dev: false, admin: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users &amp; System Administration"
        description="Inspect backend API status, team accounts, role permissions, and the system audit trail."
        actions={
          <button
            type="button"
            disabled={!isAdmin}
            title={
              isAdmin
                ? 'Restore initial sample dataset'
                : 'Administrator role required to reset database'
            }
            onClick={() => setIsResetConfirmOpen(true)}
            className={isAdmin ? ui.btnDanger : ui.btnSecondary}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Database
          </button>
        }
      />

      {/* 1. REST API Health & Storage Mode */}
      <section aria-labelledby="admin-api-heading" className={`${ui.card} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`p-2 rounded-lg border ${
                backendHealth.connected
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="admin-api-heading" className="text-sm font-semibold text-slate-900">
                  REST API Health &amp; Storage Mode
                </h2>
                <StatusBadge
                  className={
                    backendHealth.connected
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }
                >
                  {backendHealth.checking
                    ? 'Checking'
                    : backendHealth.connected
                    ? 'API Online'
                    : 'Local Fallback'}
                </StatusBadge>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{backendHealth.message}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshHealth}
            disabled={backendHealth.checking}
            className={ui.btnSecondary}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${backendHealth.checking ? 'animate-spin' : ''}`} />
            Check API
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-3 border-t border-slate-100">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block font-medium">Presentation Layer</span>
            <span className="font-semibold text-slate-900">React 19 + Tailwind CSS</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block font-medium">Application Service</span>
            <span className="font-semibold text-slate-900">REST API (/api/v1)</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block font-medium">Active Persistence</span>
            <span className="font-semibold text-slate-900">
              {backendHealth.connected
                ? 'REST API + Local Sync'
                : 'Browser localStorage (Offline Fallback)'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Team Accounts */}
      <section aria-labelledby="admin-team-heading" className="space-y-3">
        <h2
          id="admin-team-heading"
          className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"
        >
          <Users className="h-4 w-4 text-indigo-600" />
          Team Accounts ({users.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {users.map(u => {
            const role = ROLES[u.role];
            const isCurrent = u.id === currentUser?.id;
            return (
              <div
                key={u.id}
                className={`${ui.card} p-4 space-y-2 ${
                  isCurrent ? 'ring-2 ring-indigo-500/30 border-indigo-300' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-semibold text-xs text-indigo-700 shrink-0">
                      {u.avatar}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-slate-900 truncate">{u.name}</h3>
                      <span className="text-[11px] text-slate-500 font-mono truncate block">
                        {u.email}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <StatusBadge className={role?.badge}>{role?.label}</StatusBadge>
                  {isCurrent && (
                    <span className="text-[11px] font-medium text-indigo-600">Active</span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{u.title}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. RBAC Permissions Matrix */}
      <section aria-labelledby="admin-rbac-heading" className="space-y-3">
        <h2
          id="admin-rbac-heading"
          className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"
        >
          <Lock className="h-4 w-4 text-emerald-600" />
          Role-Based Access Control (RBAC) Matrix
        </h2>

        <div className={ui.tableWrap}>
          <table className="w-full text-left text-xs">
            <thead className={ui.tableHead}>
              <tr>
                <th className="py-2.5 px-4">Capability</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Test Manager</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">QA Tester</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Developer</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rolePermissions.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{p.module}</td>
                  {[p.manager, p.tester, p.dev, p.admin].map((allowed, colIdx) => (
                    <td key={colIdx} className="py-2.5 px-3 text-center">
                      {allowed ? (
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-600 mx-auto"
                          aria-label="Permitted"
                        />
                      ) : (
                        <span className="text-slate-300" aria-label="Not permitted">
                          —
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. System Audit Trail */}
      <section aria-labelledby="admin-audit-heading" className="space-y-3">
        <h2
          id="admin-audit-heading"
          className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"
        >
          <History className="h-4 w-4 text-indigo-600" />
          System Audit Trail ({logs.length})
        </h2>

        <div className={`${ui.tableWrap} max-h-72 overflow-y-auto`}>
          <table className="w-full text-left text-xs">
            <thead className={`${ui.tableHead} sticky top-0`}>
              <tr>
                <th className="py-2 px-3 whitespace-nowrap">Timestamp</th>
                <th className="py-2 px-3 whitespace-nowrap">Action</th>
                <th className="py-2 px-3 whitespace-nowrap">Actor</th>
                <th className="py-2 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-indigo-700 border border-slate-200">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-700 whitespace-nowrap">{log.user}</td>
                  <td className="py-2 px-3 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={() => {
          resetDatabase();
          onShowToast?.('Workspace database restored to initial sample dataset.');
        }}
        title="Reset Workspace Database?"
        description="This action permanently clears all created requirements, test cases, cycles, executions, defects, and audit logs in browser storage, restoring the initial sample dataset."
        confirmLabel="Reset Database"
        danger
      />
    </div>
  );
}
