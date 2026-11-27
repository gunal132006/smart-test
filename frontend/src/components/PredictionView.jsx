import React, { useState } from 'react';
import {
  Zap,
  ChevronDown,
  ChevronUp,
  BookOpen,
  PlayCircle
} from 'lucide-react';
import { TEST_PRIORITY, TEST_LEVELS } from '../types';
import { PageHeader, StatusBadge, ui } from './ui';

export default function PredictionView({ state, onLaunchRunner }) {
  const { testCases } = state;

  const [selectedModule, setSelectedModule] = useState('Authentication');
  const [locInput, setLocInput] = useState(1450);
  const [complexityInput, setComplexityInput] = useState(24);
  const [churnInput, setChurnInput] = useState(18);
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  // Logistic risk calculation (clamped 5% - 98%)
  const zScore = locInput * 0.001 + complexityInput * 0.06 + churnInput * 0.05 - 2.2;
  const defectProbability = Math.min(
    Math.max(Math.round((1 / (1 + Math.exp(-zScore))) * 100), 5),
    98
  );

  // Cost-Cognizant Test Case Prioritization (Severity Weight * 10 / Estimated Time)
  const prioritizedTests = testCases
    .map(tc => {
      const sevWeight =
        tc.priority === 'CRITICAL'
          ? 10
          : tc.priority === 'HIGH'
          ? 7
          : tc.priority === 'MEDIUM'
          ? 4
          : 2;
      const estTimeSec = tc.steps && tc.steps.length > 0 ? tc.steps.length * 6 : 15;
      const priorityScore = parseFloat(((sevWeight * 10) / estTimeSec).toFixed(2));
      return {
        ...tc,
        sevWeight,
        estTimeSec,
        priorityScore,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  function handleModuleChange(mod) {
    setSelectedModule(mod);
    if (mod === 'Authentication') {
      setLocInput(1450);
      setComplexityInput(24);
      setChurnInput(18);
    } else if (mod === 'Execution Engine') {
      setLocInput(2300);
      setComplexityInput(35);
      setChurnInput(28);
    } else if (mod === 'Defect Tracking') {
      setLocInput(1100);
      setComplexityInput(14);
      setChurnInput(10);
    } else {
      setLocInput(850);
      setComplexityInput(9);
      setChurnInput(6);
    }
  }

  const riskPalette =
    defectProbability >= 65
      ? {
          box: 'bg-rose-50 border-rose-200 text-rose-900',
          bar: 'bg-rose-600',
          badge: 'bg-rose-100 text-rose-800 border-rose-200',
          label: 'High Risk — Prioritize for Intensive Regression',
        }
      : defectProbability >= 40
      ? {
          box: 'bg-amber-50 border-amber-200 text-amber-900',
          bar: 'bg-amber-500',
          badge: 'bg-amber-100 text-amber-800 border-amber-200',
          label: 'Moderate Risk — Unit & Integration Testing Recommended',
        }
      : {
          box: 'bg-emerald-50 border-emerald-200 text-emerald-900',
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          label: 'Low Risk — Standard Verification Sufficient',
        };

  return (
    <div className="space-y-5">
      <PageHeader
        title="ML Defect Prediction &amp; Prioritization"
        description="Estimate module defect probability from static complexity metrics and rank regression tests by cost-cognizant score."
      />

      {/* Primary Tool 1: Module Defect Risk Classifier (controls + risk side-by-side on lg+) */}
      <div className={`${ui.card} p-5`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Module Defect Risk Classifier</h2>
              <p className="text-xs text-slate-500">
                Adjust static code metrics with the sliders or keyboard-accessible number inputs.
              </p>
            </div>

            <div>
              <label htmlFor="pred-module" className={ui.label}>
                Target Software Module
              </label>
              <select
                id="pred-module"
                value={selectedModule}
                onChange={e => handleModuleChange(e.target.value)}
                className={`${ui.select} w-full`}
              >
                <option value="Authentication">Authentication &amp; JWT Service</option>
                <option value="Execution Engine">Level-Wise Execution &amp; Runner Engine</option>
                <option value="Defect Tracking">Defect Lifecycle &amp; Triage Service</option>
                <option value="Reporting">Analytics &amp; Export Generator</option>
              </select>
            </div>

            <div className="space-y-3">
              {/* SLOC */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="pred-loc-range" className="text-xs font-medium text-slate-700">
                    Source Lines of Code (SLOC)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      aria-label="SLOC numeric value"
                      min={200}
                      max={5000}
                      step={50}
                      value={locInput}
                      onChange={e =>
                        setLocInput(Math.min(5000, Math.max(200, Number(e.target.value) || 200)))
                      }
                      className="w-20 h-7 px-2 rounded border border-slate-300 text-xs font-mono text-right text-slate-900"
                    />
                    <span className="text-xs text-slate-500">lines</span>
                  </div>
                </div>
                <input
                  id="pred-loc-range"
                  type="range"
                  min={200}
                  max={5000}
                  step={50}
                  value={locInput}
                  onChange={e => setLocInput(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Cyclomatic Complexity */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="pred-cc-range" className="text-xs font-medium text-slate-700">
                    McCabe Cyclomatic Complexity
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      aria-label="Cyclomatic complexity numeric value"
                      min={1}
                      max={60}
                      value={complexityInput}
                      onChange={e =>
                        setComplexityInput(Math.min(60, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-20 h-7 px-2 rounded border border-slate-300 text-xs font-mono text-right text-slate-900"
                    />
                    <span className="text-xs text-slate-500">paths</span>
                  </div>
                </div>
                <input
                  id="pred-cc-range"
                  type="range"
                  min={1}
                  max={60}
                  value={complexityInput}
                  onChange={e => setComplexityInput(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Code Churn */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="pred-churn-range" className="text-xs font-medium text-slate-700">
                    Recent Commit Code Churn Rate
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      aria-label="Code churn numeric value"
                      min={1}
                      max={50}
                      value={churnInput}
                      onChange={e =>
                        setChurnInput(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="w-20 h-7 px-2 rounded border border-slate-300 text-xs font-mono text-right text-slate-900"
                    />
                    <span className="text-xs text-slate-500">changes/wk</span>
                  </div>
                </div>
                <input
                  id="pred-churn-range"
                  type="range"
                  min={1}
                  max={50}
                  value={churnInput}
                  onChange={e => setChurnInput(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Calculated Risk Result (beside controls on lg+, directly below on narrow) */}
          <div className="lg:col-span-5 flex flex-col">
            <div
              className={`flex-1 p-5 rounded-xl border flex flex-col justify-between ${riskPalette.box}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Predicted Defect Risk
                  </span>
                  <StatusBadge className={riskPalette.badge}>{selectedModule}</StatusBadge>
                </div>
                <div className="text-4xl font-bold mt-4 tabular-nums">{defectProbability}%</div>
                <div className="w-full bg-white/80 rounded-full h-2 mt-3 overflow-hidden border border-black/5">
                  <div
                    className={`h-2 rounded-full transition-all ${riskPalette.bar}`}
                    style={{ width: `${defectProbability}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-black/10 space-y-1 text-xs">
                <div className="font-semibold">{riskPalette.label}</div>
                <div className="opacity-80 font-mono text-[11px]">
                  z = {zScore.toFixed(2)} • {locInput} LOC • {complexityInput} CC • {churnInput} churn/wk
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Tool 2: Cost-Cognizant Prioritization Ranked Table */}
      <div className={`${ui.card} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-600" />
              Cost-Cognizant Test Prioritization
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by (Severity Weight &times; 10) &divide; Estimated Execution Time (6s per step, 15s default).
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {prioritizedTests.length} test cases ranked
          </span>
        </div>

        <div className={ui.tableWrap}>
          <table className="w-full text-left text-xs">
            <thead className={ui.tableHead}>
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Rank</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Test ID</th>
                <th className="py-2.5 px-3">Title</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Level</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Severity Weight</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Est. Time</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Score</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {prioritizedTests.map((tc, idx) => (
                <tr key={tc.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                    #{idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 whitespace-nowrap">
                    {tc.code}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900 max-w-xs truncate">
                    {tc.title}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusBadge className={TEST_LEVELS[tc.testLevel]?.badge}>
                      {TEST_LEVELS[tc.testLevel]?.shortLabel || tc.testLevel}
                    </StatusBadge>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusBadge className={TEST_PRIORITY[tc.priority]?.badge}>
                      {tc.priority} ({tc.sevWeight})
                    </StatusBadge>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {tc.estTimeSec}s
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                    {tc.priorityScore}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onLaunchRunner(tc)}
                      className={ui.btnGhost}
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-indigo-600" />
                      Run
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Research Methodology & Citations */}
      <div className={`${ui.card} overflow-hidden`}>
        <button
          type="button"
          onClick={() => setMethodologyOpen(v => !v)}
          aria-expanded={methodologyOpen}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
        >
          <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Research Methodology &amp; References
          </span>
          {methodologyOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {methodologyOpen && (
          <div className="px-5 pb-5 pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-semibold text-slate-900">
                Logistic Risk Classifier (Matloob et al., 2021 &amp; Li et al., 2025)
              </div>
              <p>
                Implemented as a parametric logistic sigmoid over static code metrics:{' '}
                <code className="font-mono text-slate-800">
                  z = 0.001·SLOC + 0.06·Complexity + 0.05·Churn − 2.2
                </code>
                , mapped via <code className="font-mono text-slate-800">1 / (1 + e^-z)</code> and
                clamped between 5% and 98%.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-semibold text-slate-900">
                Value-Based Cost-Cognizant Prioritization (Ahmed et al., 2022 PLoS ONE)
              </div>
              <p>
                Orders regression test cases by fault-severity weight (Critical=10, High=7,
                Medium=4, Low=2) scaled by 10 and divided by estimated execution duration in seconds.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
