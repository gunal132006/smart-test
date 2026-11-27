import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Bug,
  AlertTriangle,
  Server,
  Info,
  RotateCcw,
  ChevronDown,
  MoreVertical,
  Menu,
  Activity
} from 'lucide-react';
import { ROLES } from '../types';
import { getState, setCurrentUser, resetDatabase, subscribe } from '../storage';
import { checkBackendHealth, BACKEND_BASE_URL } from '../api';
import { computeExecutionMetrics, computeDefectMetrics } from '../metrics';
import { ConfirmDialog } from './ui';

export default function Navbar({ onOpenInfo, onOpenMobileMenu, onShowToast }) {
  const [state, setState] = useState(getState());
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ connected: false, checking: true });

  const roleMenuRef = useRef(null);
  const statusPopoverRef = useRef(null);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    const unsub = subscribe(setState);
    let active = true;

    async function checkHealth() {
      const res = await checkBackendHealth();
      if (active) {
        setBackendStatus({ connected: res.connected, checking: false });
      }
    }

    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => {
      active = false;
      unsub();
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
      if (statusPopoverRef.current && !statusPopoverRef.current.contains(e.target)) {
        setStatusPopoverOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setRoleMenuOpen(false);
        setStatusPopoverOpen(false);
        setMoreMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const { users, currentUser, executions, defects } = state;

  // Shared metric logic (global scope across all cycles and dates)
  const { totalRuns, passRate, passRatioLabel } = computeExecutionMetrics(executions);
  const { openDefects, criticalOpen } = computeDefectMetrics(defects);
  const openCount = openDefects.length;
  const criticalCount = criticalOpen.length;
  const isAdmin = currentUser?.role === 'ADMIN';

  return (
    <>
      <header className="no-print sticky top-0 z-40 h-14 bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2">
        {/* Left: Mobile drawer trigger + SmartTest Brand */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            title="Open navigation menu"
            className="md:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="font-semibold text-sm sm:text-base tracking-tight text-slate-900 block whitespace-nowrap">
                SmartTest
              </span>
              <span className="text-[11px] text-slate-500 hidden xl:block whitespace-nowrap">
                QA &amp; Defect Management
              </span>
            </div>
          </div>
        </div>

        {/* Center: Global Status Chips (Desktop / Wide Preview) */}
        <div className="hidden lg:flex items-center gap-2 text-xs">
          <div
            title={`Global Pass Rate across all cycles & dates: ${passRatioLabel} passed (${passRate}%)`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="text-emerald-700">Global Pass</span>
            <span className="font-semibold tabular-nums">
              {totalRuns > 0 ? `${passRate}%` : 'No runs'}
            </span>
          </div>

          <div
            title={`Project-wide open defects (not Verified & Closed): ${openCount}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 whitespace-nowrap shrink-0"
          >
            <Bug className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
            <span>Open Defects</span>
            <span className="font-semibold text-slate-900 tabular-nums">{openCount}</span>
          </div>

          {criticalCount > 0 && (
            <div
              title={`Open Critical (S1) release blockers: ${criticalCount}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" aria-hidden="true" />
              <span>Critical S1</span>
              <span className="font-semibold tabular-nums">{criticalCount}</span>
            </div>
          )}

          <div
            title={
              backendStatus.connected
                ? `REST API Connected (${BACKEND_BASE_URL})`
                : 'Backend offline — using local browser storage'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 ${
              backendStatus.connected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Server className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-medium">
              {backendStatus.checking
                ? 'Checking API'
                : backendStatus.connected
                ? 'API Online'
                : 'Local Store'}
            </span>
          </div>
        </div>

        {/* Right: Compact Status Popover (< lg), Role Switcher, Overflow Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="relative lg:hidden" ref={statusPopoverRef}>
            <button
              type="button"
              onClick={() => setStatusPopoverOpen(v => !v)}
              aria-expanded={statusPopoverOpen}
              aria-label={`Global Pass Rate ${totalRuns > 0 ? `${passRate}%` : 'No runs'} — open status summary`}
              title={`Global Pass Rate (all cycles): ${
                totalRuns > 0 ? `${passRate}% (${passRatioLabel})` : 'No runs yet'
              } • Open Defects: ${openCount}`}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200/70 border border-slate-200 text-xs font-medium text-slate-700 whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span className="tabular-nums">{totalRuns > 0 ? `${passRate}%` : '—'}</span>
              {criticalCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 font-semibold text-[11px] tabular-nums">
                  S1: {criticalCount}
                </span>
              )}
            </button>

            {statusPopoverOpen && (
              <div className="absolute right-0 mt-1.5 w-68 rounded-xl bg-white border border-slate-200 shadow-lg p-3 z-50 space-y-2 text-xs">
                <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1.5">
                  Project-Wide QA Status
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Global Pass Rate (all cycles)</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {totalRuns > 0 ? `${passRate}% (${passRatioLabel})` : 'No runs yet'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Open Defects</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{openCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Critical (S1) Blockers</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      criticalCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {criticalCount}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                  <span className="text-slate-600">Backend Mode</span>
                  <span
                    className={`font-medium ${
                      backendStatus.connected ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {backendStatus.connected ? 'API Online' : 'Local Store'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Role Switcher */}
          <div className="relative" ref={roleMenuRef}>
            <button
              type="button"
              onClick={() => setRoleMenuOpen(v => !v)}
              aria-expanded={roleMenuOpen}
              aria-label="Switch active user role"
              className="flex items-center gap-2 h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-left transition-colors"
            >
              <div className="h-6 w-6 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-semibold text-[11px] text-indigo-700 shrink-0">
                {currentUser?.avatar || 'U'}
              </div>
              <div className="hidden sm:block leading-tight min-w-0">
                <div className="text-xs font-medium text-slate-900 truncate max-w-[130px] md:max-w-[165px]">
                  {currentUser?.name}
                </div>
                <div className="text-[10px] font-medium text-indigo-600 truncate">
                  {ROLES[currentUser?.role]?.label || currentUser?.role}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-100 mb-1">
                  Switch Active Role
                </div>
                {users.map(u => {
                  const roleConfig = ROLES[u.role];
                  const isCurrent = u.id === currentUser?.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setCurrentUser(u);
                        setRoleMenuOpen(false);
                        onShowToast?.(`Switched active role to ${roleConfig?.label} — ${u.name}`);
                      }}
                      className={`w-full text-left p-2 rounded-lg flex items-start gap-2.5 transition-colors ${
                        isCurrent
                          ? 'bg-indigo-50 border border-indigo-200'
                          : 'hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-semibold text-xs text-slate-700 shrink-0 mt-0.5">
                        {u.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {u.name}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded border font-medium whitespace-nowrap ${roleConfig?.badge}`}
                          >
                            {roleConfig?.shortLabel || roleConfig?.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{u.title}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Overflow menu for Platform Info & Reset Database */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setMoreMenuOpen(v => !v)}
              aria-expanded={moreMenuOpen}
              aria-label="Workspace options"
              title="Platform Info & Workspace Options"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {moreMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onOpenInfo();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <Info className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>Platform Info</span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  role="menuitem"
                  disabled={!isAdmin}
                  title={
                    isAdmin
                      ? 'Reset workspace to initial sample dataset'
                      : 'Administrator role required to reset database'
                  }
                  onClick={() => {
                    if (!isAdmin) return;
                    setMoreMenuOpen(false);
                    setIsResetConfirmOpen(true);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 font-medium ${
                    isAdmin ? 'text-rose-700 hover:bg-rose-50' : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <div>
                    <div className="leading-tight">Reset Database</div>
                    {!isAdmin && (
                      <div className="text-[10px] text-slate-400 font-normal">
                        Admin role required
                      </div>
                    )}
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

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
    </>
  );
}
