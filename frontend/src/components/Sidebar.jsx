import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  Layers,
  CheckSquare,
  PlayCircle,
  Bug,
  FileBarChart2,
  BrainCircuit,
  Settings,
  X
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'requirements', label: 'Requirements & RTM', icon: Layers },
  { id: 'testcases', label: 'Test Design', icon: CheckSquare },
  { id: 'execution', label: 'Level Execution', icon: PlayCircle },
  { id: 'defects', label: 'Defect Tracking', icon: Bug },
  { id: 'reports', label: 'Reports & Sign-Off', icon: FileBarChart2 },
  { id: 'prediction', label: 'ML Prediction', icon: BrainCircuit },
  { id: 'admin', label: 'Users & Admin', icon: Settings },
];

export default function Sidebar({ activeTab, setActiveTab, mobileOpen, onCloseMobile }) {
  useEffect(() => {
    if (!mobileOpen) return undefined;
    function handleEsc(e) {
      if (e.key === 'Escape') onCloseMobile();
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileOpen, onCloseMobile]);

  function handleSelect(id) {
    setActiveTab(id);
    onCloseMobile?.();
  }

  return (
    <>
      {/* Desktop & Intermediate Width Sidebar (compact icon rail at md, full labels at lg+) */}
      <aside
        aria-label="Primary navigation"
        className="no-print hidden md:flex flex-col w-16 lg:w-56 shrink-0 bg-white border-r border-slate-200 min-h-[calc(100vh-3.5rem)] py-3 px-2 lg:px-2.5 transition-all"
      >
        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-center lg:justify-start gap-2.5 h-9 px-2.5 rounded-lg text-sm transition-colors border ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-medium'
                    : 'bg-transparent text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900 font-normal'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="hidden lg:inline truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block pt-3 mt-3 border-t border-slate-200 px-2 text-[11px] text-slate-400">
          SmartTest QA v2.0
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative w-64 max-w-[80vw] bg-white border-r border-slate-200 h-full flex flex-col p-3 shadow-xl z-10"
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <span className="font-semibold text-sm text-slate-900">SmartTest Navigation</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="space-y-1 flex-1 overflow-y-auto">
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 h-10 px-3 rounded-lg text-sm transition-colors border ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-medium'
                        : 'text-slate-700 border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-500'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
