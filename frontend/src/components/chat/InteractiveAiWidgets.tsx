'use client';

import React, { useState } from 'react';
import { Calculator, ArrowRight, CheckCircle2, Sliders, ExternalLink, Activity } from 'lucide-react';
import Link from 'next/link';

interface InteractiveCalculatorProps {
  title: string;
  formula: string;
  variables: { name: string; symbol: string; defaultVal: number; unit: string; min?: number; max?: number; step?: number }[];
  compute: (vals: Record<string, number>) => { result: number; unit: string; steps?: string[] };
}

export function InteractiveCalculatorCard({ title, formula, variables, compute }: InteractiveCalculatorProps) {
  const [vals, setVals] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    variables.forEach(v => { init[v.symbol] = v.defaultVal; });
    return init;
  });

  const { result, unit, steps } = compute(vals);

  return (
    <div className="my-3 p-4 rounded-2xl bg-[#090f1e] border border-cyan-500/30 shadow-lg text-slate-100 text-xs">
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-white/10">
        <span className="flex items-center gap-2 font-bold text-cyan-300">
          <Calculator className="w-4 h-4 text-cyan-400" />
          {title}
        </span>
        <span className="font-mono text-[11px] text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40">
          {formula}
        </span>
      </div>

      {/* Sliders / Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        {variables.map((v) => (
          <div key={v.symbol} className="p-2 rounded-xl bg-black/30 border border-white/5 space-y-1">
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>{v.name} ({v.symbol})</span>
              <span className="font-mono text-cyan-300 font-bold">{vals[v.symbol]} {v.unit}</span>
            </div>
            <input
              type="range"
              min={v.min ?? 1}
              max={v.max ?? 100}
              step={v.step ?? 1}
              value={vals[v.symbol]}
              onChange={(e) => setVals({ ...vals, [v.symbol]: parseFloat(e.target.value) || 0 })}
              className="w-full accent-cyan-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
            />
          </div>
        ))}
      </div>

      {/* Output Badge */}
      <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/60 to-blue-950/60 border border-cyan-500/40 flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Computed Value</span>
          <span className="text-lg font-bold font-mono text-emerald-300">
            {result.toLocaleString('en-US', { maximumFractionDigits: 3 })} <span className="text-xs text-slate-300 font-normal">{unit}</span>
          </span>
        </div>
        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
      </div>

      {steps && steps.length > 0 && (
        <div className="mt-2 text-[10px] font-mono text-slate-400 space-y-0.5">
          {steps.map((s, i) => <div key={i}>• {s}</div>)}
        </div>
      )}
    </div>
  );
}

interface LabShortcutProps {
  labId: string;
  labTitle: string;
  category: string;
  suggestedAction: string;
}

export function InteractiveLabLaunchCard({ labId, labTitle, category, suggestedAction }: LabShortcutProps) {
  return (
    <div className="my-3 p-3.5 rounded-2xl bg-[#0b1426] border border-cyan-500/40 shadow-lg flex items-center justify-between gap-3 text-xs">
      <div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-400 uppercase">
          <Activity className="w-3.5 h-3.5" />
          <span>Interactive 3D Simulation</span>
        </div>
        <h4 className="font-bold text-white text-sm mt-0.5">{labTitle}</h4>
        <p className="text-[11px] text-slate-300 mt-0.5">{suggestedAction}</p>
      </div>

      <Link
        href={`/labs/${labId}`}
        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-950/50 shrink-0 transition-all font-mono"
      >
        <span>LAUNCH</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
