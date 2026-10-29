'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { physicsApi } from '@/api/physics';
import Link from 'next/link';

const CLASS_METADATA: Record<number, { title: string; subtitle: string; icon: string; theme: string }> = {
  6: {
    title: 'Class 6 — Introduction to Physical Sciences',
    subtitle: 'Measurements, Motion, Electricity, Heat, Light, and Magnets',
    icon: '🔭',
    theme: 'from-sky-500 to-blue-600',
  },
  7: {
    title: 'Class 7 — Physical Concepts & Energy',
    subtitle: 'Measurement of Area & Density, Motion, Heat Modes, Circuits, and Spherical Mirrors',
    icon: '💡',
    theme: 'from-teal-500 to-emerald-600',
  },
  8: {
    title: 'Class 8 — Intermediate Physics & Measurement Tools',
    subtitle: 'Precision Measurement, Fluids & Pressure, Optics, Thermal Energy, Static Electricity, and Sound Acoustics',
    icon: '⚙️',
    theme: 'from-green-500 to-teal-600',
  },
  9: {
    title: 'Class 9 — Foundations of Physics',
    subtitle: 'Vernier Measurement, Kinematics, Forces & Laws of Motion, Sound, and Gravitation',
    icon: '🚀',
    theme: 'from-blue-600 to-indigo-600',
  },
  10: {
    title: 'Class 10 — Core Science & Physics',
    subtitle: 'Laws of Motion, Optics, Electricity, Acoustics, and Nuclear Physics',
    icon: '⚡',
    theme: 'from-emerald-600 to-teal-500',
  },
  11: {
    title: 'Class 11 — Higher Secondary I',
    subtitle: 'Vectors, Gravitation, Thermodynamics, Oscillations, and Properties of Matter',
    icon: '⚛️',
    theme: 'from-purple-600 to-indigo-500',
  },
  12: {
    title: 'Class 12 — Higher Secondary II (Board Final)',
    subtitle: 'Electrostatics, Magnetism, AC Circuits, Optics, Dual Nature, and Semiconductors',
    icon: '🎯',
    theme: 'from-rose-600 to-pink-500',
  },
};

export default function ClassDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const classId = parseInt(unwrappedParams.id, 10) || 12;
  const meta = CLASS_METADATA[classId] || CLASS_METADATA[12];

  const [selectedUnit, setSelectedUnit] = useState<any | null>(null);

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', classId],
    queryFn: () => physicsApi.getChapters(classId),
  });

  return (
    <div className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Class Specific Header */}
      <div className="relative rounded-3xl overflow-hidden liquid-glass p-6 md:p-8 border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${meta.theme} flex items-center justify-center text-3xl shadow-xl shadow-indigo-950/50`}>
            {meta.icon}
          </div>
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 text-cyan-300 text-[10px] font-mono uppercase tracking-wider mb-1">
              Official State Board Physics
            </div>
            <h1 className="text-xl md:text-3xl font-extrabold text-white tracking-tight">
              {meta.title}
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/physics/revision-pdf/${classId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="liquid-glass px-4 py-2.5 rounded-xl text-xs font-bold text-cyan-300 hover:text-white border border-cyan-500/30 hover:border-cyan-400 flex items-center gap-2 shadow-lg shadow-cyan-950/40 transition-all"
          >
            <span>📥 Download Revision PDF</span>
          </a>
          <Link
            href={`/dashboard`}
            className="liquid-glass-button px-4 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow-lg shadow-indigo-500/20"
          >
            <span>Ask Universal AI Mentor</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* Main Two-Column View: Left Units Browser + Right In-Depth Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Units List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Syllabus Units ({chapters.length})
            </h2>
            <span className="text-[11px] font-mono text-slate-400">Class {classId}</span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-20 rounded-2xl bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : chapters.length === 0 ? (
            <div className="liquid-glass rounded-2xl p-8 text-center text-slate-500 font-mono text-sm">
              No units indexed yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              {chapters.map((ch: any, idx: number) => {
                const isSelected = (selectedUnit?.id || chapters[0]?.id) === ch.id;
                return (
                  <button
                    key={ch.id || idx}
                    onClick={() => setSelectedUnit(ch)}
                    className={`w-full text-left p-4 rounded-2xl transition-all duration-200 border flex items-center gap-3.5 group ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600/30 via-purple-600/20 to-transparent border-indigo-400/50 shadow-md shadow-indigo-950'
                        : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/5'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors ${
                      isSelected ? 'bg-indigo-600 text-white' : 'bg-white/5 border border-white/10 text-indigo-300 group-hover:border-indigo-400/50'
                    }`}>
                      {ch.chapter_number || idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold transition-colors line-clamp-1 ${
                        isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'
                      }`}>
                        {ch.chapter_name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {ch.topics?.length ? `${ch.topics.length} Sections / Topics` : 'Unit Overview'}
                      </p>
                    </div>

                    <span className="text-slate-600 group-hover:text-indigo-400 text-xs">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: In-Depth Unit Breakdown (7 Cols) */}
        <div className="lg:col-span-7">
          {(() => {
            const active = selectedUnit || chapters[0];
            if (!active) {
              return (
                <div className="liquid-glass rounded-3xl p-12 text-center text-slate-500 font-mono text-sm">
                  Select a syllabus unit from the list to inspect its contents.
                </div>
              );
            }

            return (
              <div className="liquid-glass rounded-3xl p-6 md:p-8 space-y-6 border border-white/10 shadow-2xl">
                {/* Unit Header */}
                <div className="border-b border-white/10 pb-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono font-semibold">
                      Unit {active.chapter_number}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">Class {classId} Physics</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white tracking-tight">
                    {active.chapter_name}
                  </h3>
                </div>

                {/* Learning Objectives */}
                {active.learning_objectives?.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <span>🎯</span>
                      <span>Target Learning Outcomes</span>
                    </h4>
                    <ul className="space-y-1.5">
                      {active.learning_objectives.map((obj: string, i: number) => (
                        <li key={i} className="text-xs text-slate-300 flex items-start gap-2 bg-white/[0.02] p-2.5 rounded-xl border border-white/5">
                          <span className="text-indigo-400 font-bold">✓</span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Topics / Sections */}
                {active.topics?.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <span>📖</span>
                      <span>Core Curriculum Topics</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {active.topics.map((top: any, i: number) => {
                        const title = typeof top === 'string' ? top : (top.title || top.topic_name || `Topic ${i+1}`);
                        const desc = typeof top === 'object' ? top.desc : null;
                        return (
                          <div key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                            <p className="text-xs font-bold text-slate-200">{title}</p>
                            {desc && <p className="text-[11px] text-slate-400 leading-relaxed">{desc}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Key Formulas if available */}
                {active.key_formulas?.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <span>🧮</span>
                      <span>Key Mathematical Relations & Units</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {active.key_formulas.map((f: any, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/20 font-mono text-xs">
                          <p className="text-slate-400 text-[10px] uppercase font-sans font-semibold">{f.name || f.formula_name}</p>
                          <p className="text-cyan-300 font-bold text-sm my-0.5">{f.formula}</p>
                          {f.units && <p className="text-[10px] text-slate-500">{f.units}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Direct Action: Solve or Practice this Unit */}
                <div className="pt-4 border-t border-white/10 flex flex-wrap gap-3">
                  <Link
                    href={`/chat?mode=learn&class=${classId}&chapter=${encodeURIComponent(active.chapter_name)}`}
                    className="liquid-glass-button px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-2"
                  >
                    <span>⚡ Teach Me This Unit</span>
                    <span>→</span>
                  </Link>

                  <Link
                    href={`/chat?mode=numerical&class=${classId}&chapter=${encodeURIComponent(active.chapter_name)}`}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition"
                  >
                    🔢 Solve Unit Numericals
                  </Link>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
