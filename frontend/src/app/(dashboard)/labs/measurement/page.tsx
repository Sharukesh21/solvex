'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';

export default function MeasurementLab() {
  const [readingMm, setReadingMm] = useState(24.5); // actual simulated dimension

  // Vernier Scale calculations (Least count = 0.1 mm)
  const msr = Math.floor(readingMm); // Main scale reading in mm
  const vsr = Math.round((readingMm - msr) * 10); // Vernier division coincident (0 to 9)

  // Screw gauge calculations (Pitch = 1 mm, 100 divisions, LC = 0.01 mm)
  const psr = Math.floor(readingMm);
  const hsd = Math.round((readingMm - psr) * 100);

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 liquid-glass p-5 rounded-2xl border border-white/10 shadow-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">📏</span>
              <h1 className="text-lg md:text-xl font-bold text-white">
                Precision Measurement: Vernier Caliper & Screw Gauge
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-green-500/10 border border-green-400/30 text-green-300 text-[10px] font-mono">
                Class 6–8 Practical
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Interactive least count & optical alignment instrument simulation.
            </p>
          </div>
        </div>

        <div className="flex gap-3 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-cyan-300">
            True Diameter: {readingMm.toFixed(2)} mm
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-amber-300">
            = {(readingMm / 10).toFixed(3)} cm
          </span>
        </div>
      </div>

      {/* Main Two Interactive Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vernier Caliper Card */}
        <div className="liquid-glass rounded-3xl p-6 border border-white/10 shadow-2xl space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <span>🔬</span>
              <span>1. Vernier Caliper (LC = 0.1 mm)</span>
            </h2>
            <span className="text-[11px] font-mono text-cyan-400">Class 8–9 Core Tool</span>
          </div>

          {/* Interactive Scale Graphic */}
          <div className="p-6 rounded-2xl bg-[#060911] border border-white/10 space-y-4 font-mono">
            {/* Main Scale */}
            <div>
              <p className="text-[11px] text-slate-400 mb-1">MAIN SCALE (MSR)</p>
              <div className="relative h-12 bg-slate-900 border border-slate-700 rounded-lg flex items-end px-3">
                <div className="flex justify-between w-full text-[10px] text-slate-400 pb-1">
                  {[0, 10, 20, 30, 40, 50].map((val) => (
                    <div key={val} className="flex flex-col items-center">
                      <div className="h-4 w-[1px] bg-slate-500 mb-0.5" />
                      <span>{val}mm</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sliding Vernier Jaws Indicator */}
            <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/20 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Main Scale Reading (MSR):</span>
                <span className="font-bold text-indigo-300">{msr} mm</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Coinciding Vernier Division (VSR):</span>
                <span className="font-bold text-cyan-300">{vsr} div</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-white/10 font-bold">
                <span className="text-white">Total = MSR + (VSR × 0.1 mm):</span>
                <span className="text-emerald-400 text-sm">{(msr + vsr * 0.1).toFixed(1)} mm</span>
              </div>
            </div>
          </div>
        </div>

        {/* Screw Gauge Card */}
        <div className="liquid-glass rounded-3xl p-6 border border-white/10 shadow-2xl space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <span>🔩</span>
              <span>2. Micrometer Screw Gauge (LC = 0.01 mm)</span>
            </h2>
            <span className="text-[11px] font-mono text-emerald-400">High Precision Wire Gage</span>
          </div>

          <div className="p-6 rounded-2xl bg-[#060911] border border-white/10 space-y-4 font-mono">
            {/* Pitch Scale Readout */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Pitch Scale Reading (PSR):</span>
                <span className="font-bold text-emerald-300">{psr} mm</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Head Scale Division (HSD):</span>
                <span className="font-bold text-amber-300">{hsd} div</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-white/10 font-bold">
                <span className="text-white">Total = PSR + (HSD × 0.01 mm):</span>
                <span className="text-cyan-400 text-sm">{(psr + hsd * 0.01).toFixed(2)} mm</span>
              </div>
            </div>

            {/* Slider to adjust the physical object dimension */}
            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs font-sans">
                <span className="text-slate-300">Adjust Object Thickness:</span>
                <span className="font-mono text-cyan-400 font-bold">{readingMm} mm</span>
              </div>
              <input
                type="range"
                min="2.0"
                max="45.0"
                step="0.05"
                value={readingMm}
                onChange={(e) => setReadingMm(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>2.0 mm (Thin Wire)</span>
                <span>45.0 mm (Sphere/Cylinder)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
