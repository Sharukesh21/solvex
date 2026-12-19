'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { physicsApi } from '@/api/physics';
import Link from 'next/link';

const CLASS_METADATA: Record<number, { title: string; subtitle: string; icon: string; accentColor: string }> = {
  6: {
    title: 'Class 6 — Introduction to Physical Sciences',
    subtitle: 'Measurements, Motion, Electricity, Heat, Light, and Magnets',
    icon: '🔭',
    accentColor: 'var(--dp-color-surface-cool)',
  },
  7: {
    title: 'Class 7 — Physical Concepts & Energy',
    subtitle: 'Measurement of Area & Density, Motion, Heat Modes, Circuits, and Spherical Mirrors',
    icon: '💡',
    accentColor: 'var(--dp-color-surface-support)',
  },
  8: {
    title: 'Class 8 — Intermediate Physics & Measurement Tools',
    subtitle: 'Precision Measurement, Fluids & Pressure, Optics, Thermal Energy, Static Electricity, and Sound Acoustics',
    icon: '⚙️',
    accentColor: 'var(--dp-color-surface-warm)',
  },
  9: {
    title: 'Class 9 — Foundations of Physics',
    subtitle: 'Vernier Measurement, Kinematics, Forces & Laws of Motion, Sound, and Gravitation',
    icon: '🚀',
    accentColor: 'var(--dp-color-surface-compare)',
  },
  10: {
    title: 'Class 10 — Core Science & Physics',
    subtitle: 'Laws of Motion, Optics, Electricity, Acoustics, and Nuclear Physics',
    icon: '⚡',
    accentColor: 'var(--dp-color-surface-support)',
  },
  11: {
    title: 'Class 11 — Higher Secondary I',
    subtitle: 'Vectors, Gravitation, Thermodynamics, Oscillations, and Properties of Matter',
    icon: '⚛️',
    accentColor: 'var(--dp-color-surface-compare)',
  },
  12: {
    title: 'Class 12 — Higher Secondary II (Board Final)',
    subtitle: 'Electrostatics, Magnetism, AC Circuits, Optics, Dual Nature, and Semiconductors',
    icon: '🎯',
    accentColor: 'var(--dp-color-accent)',
  },
};

export default function ClassDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const classId = parseInt(unwrappedParams.id, 10) || 12;
  const meta = CLASS_METADATA[classId] || CLASS_METADATA[12];

interface ChapterUnit {
  id?: string;
  title?: string;
  chapter_name?: string;
  chapter_number?: number;
  overview?: string;
  learning_objectives?: string[];
  topics?: Array<string | { title?: string; topic_name?: string; desc?: string }>;
  key_formulas?: Array<{ name?: string; formula_name?: string; formula?: string; latex?: string; unit?: string; units?: string }>;
}

  const [selectedUnit, setSelectedUnit] = useState<ChapterUnit | null>(null);

  const { data: chapters = [], isLoading } = useQuery<ChapterUnit[]>({
    queryKey: ['chapters', classId],
    queryFn: () => physicsApi.getChapters(classId) as Promise<ChapterUnit[]>,
  });

  return (
    <div className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Class Specific Header Cushion */}
      <div
        className="clay-cushion-accent p-6 md:p-8 flex flex-wrap items-center justify-between gap-6"
        style={{ borderRadius: 'var(--dp-radius-tray)' }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-3xl flex items-center justify-center text-3xl shadow-sm"
            style={{
              background: 'var(--dp-color-surface)',
              boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.8), inset -2px -2px 4px rgba(56,49,57,0.1)',
            }}
          >
            {meta.icon}
          </div>
          <div>
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-1"
              style={{
                background: 'var(--dp-color-surface)',
                color: 'var(--dp-color-ink)',
                boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.7), inset -1px -1px 2px rgba(56,49,57,0.08)',
              }}
            >
              Official State Board Physics
            </div>
            <h1
              className="text-2xl md:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--dp-color-ink)' }}
            >
              {meta.title}
            </h1>
            <p className="text-xs md:text-sm mt-0.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || ''}/api/physics/revision-pdf/${classId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="clay-btn clay-btn-surface px-4 py-2.5 text-xs font-bold flex items-center gap-2"
          >
            <span>📥 Download Revision PDF</span>
          </a>
        </div>
      </div>

      {/* Main Two-Column View: Left Units Browser + Right In-Depth Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Units List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div
            className="flex items-center justify-between pb-2"
            style={{ borderBottom: '2px solid rgba(56,49,57,0.08)' }}
          >
            <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--dp-color-ink)' }}>
              Syllabus Units ({chapters.length})
            </h2>
            <span
              className="text-xs px-2.5 py-0.5 rounded-full font-bold"
              style={{ background: 'var(--dp-color-surface-warm)', color: 'var(--dp-color-ink)' }}
            >
              Class {classId}
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse"
                  style={{
                    background: 'var(--dp-color-surface)',
                    borderRadius: 'var(--dp-radius-surface)',
                    boxShadow: 'inset 2px 2px 5px rgba(255,255,255,0.7), inset -2px -2px 5px rgba(56,49,57,0.06)',
                  }}
                />
              ))}
            </div>
          ) : chapters.length === 0 ? (
            <div
              className="clay-tray rounded-3xl p-8 text-center text-sm font-semibold"
              style={{ color: 'var(--dp-color-ink-secondary)' }}
            >
              No units indexed yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              {chapters.map((ch: ChapterUnit, idx: number) => {
                const isSelected = (selectedUnit?.id || chapters[0]?.id) === ch.id;
                return (
                  <button
                    key={ch.id || idx}
                    onClick={() => setSelectedUnit(ch)}
                    className="w-full text-left p-4 flex items-center gap-3.5 group transition-all"
                    style={{
                      borderRadius: 'var(--dp-radius-surface)',
                      background: isSelected ? 'var(--dp-color-surface-compare)' : 'var(--dp-color-surface)',
                      boxShadow: isSelected
                        ? '0 6px 18px -3px rgba(56,49,57,0.18), inset 2px 2px 5px rgba(255,255,255,0.85), inset -2px -2px 5px rgba(56,49,57,0.12)'
                        : '0 3px 10px -2px rgba(56,49,57,0.08), inset 2px 2px 4px rgba(255,255,255,0.9), inset -2px -2px 4px rgba(56,49,57,0.06)',
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0"
                      style={{
                        background: isSelected ? 'var(--dp-color-accent)' : 'var(--dp-color-ground)',
                        color: 'var(--dp-color-ink)',
                        boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.8), inset -1px -1px 3px rgba(56,49,57,0.1)',
                      }}
                    >
                      {ch.chapter_number || idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-bold line-clamp-1"
                        style={{ color: 'var(--dp-color-ink)' }}
                      >
                        {ch.chapter_name}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                        {ch.topics?.length ? `${ch.topics.length} Sections / Topics` : 'Unit Overview'}
                      </p>
                    </div>

                    <span
                      className="text-xs font-bold"
                      style={{ color: isSelected ? 'var(--dp-color-ink)' : 'var(--dp-color-ink-secondary)' }}
                    >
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
                <div
                  className="clay-tray rounded-3xl p-12 text-center text-sm font-semibold"
                  style={{ color: 'var(--dp-color-ink-secondary)' }}
                >
                  Select a syllabus unit from the list to inspect its contents.
                </div>
              );
            }

            return (
              <div
                className="clay-tray p-6 md:p-8 space-y-6"
                style={{ borderRadius: 'var(--dp-radius-tray)' }}
              >
                {/* Unit Header */}
                <div
                  className="pb-5 space-y-2"
                  style={{ borderBottom: '2px solid rgba(56,49,57,0.08)' }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-xs font-bold"
                      style={{
                        background: 'var(--dp-color-surface-support)',
                        color: 'var(--dp-color-ink)',
                        boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.7), inset -1px -1px 2px rgba(56,49,57,0.08)',
                      }}
                    >
                      Unit {active.chapter_number}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      Class {classId} Physics
                    </span>
                  </div>
                  <h3
                    className="text-xl md:text-2xl font-black tracking-tight"
                    style={{ color: 'var(--dp-color-ink)' }}
                  >
                    {active.chapter_name}
                  </h3>
                </div>

                {/* Learning Objectives */}
                {(active.learning_objectives?.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <h4
                      className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                      style={{ color: 'var(--dp-color-ink)' }}
                    >
                      <span>🎯</span>
                      <span>Target Learning Outcomes</span>
                    </h4>
                    <ul className="space-y-2">
                      {(active.learning_objectives ?? []).map((obj: string, i: number) => (
                        <li
                          key={i}
                          className="text-xs flex items-start gap-2.5 p-3 rounded-2xl"
                          style={{
                            background: 'var(--dp-color-ground)',
                            color: 'var(--dp-color-ink)',
                            boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.8), inset -1px -1px 3px rgba(56,49,57,0.05)',
                          }}
                        >
                          <span className="font-bold" style={{ color: 'var(--dp-color-ink)' }}>✓</span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Topics / Sections */}
                {(active.topics?.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <h4
                      className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                      style={{ color: 'var(--dp-color-ink)' }}
                    >
                      <span>📖</span>
                      <span>Core Curriculum Topics</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(active.topics ?? []).map((top: string | { title?: string; topic_name?: string; desc?: string }, i: number) => {
                        const title = typeof top === 'string' ? top : (top.title || top.topic_name || `Topic ${i+1}`);
                        const desc = typeof top === 'object' ? top.desc : null;
                        return (
                          <div
                            key={i}
                            className="p-3.5 rounded-2xl space-y-1"
                            style={{
                              background: 'var(--dp-color-ground)',
                              boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.8), inset -1px -1px 3px rgba(56,49,57,0.05)',
                            }}
                          >
                            <p className="text-xs font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                              {title}
                            </p>
                            {desc && (
                              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                                {desc}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Key Formulas if available */}
                {(active.key_formulas?.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <h4
                      className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                      style={{ color: 'var(--dp-color-ink)' }}
                    >
                      <span>🧮</span>
                      <span>Key Mathematical Relations & Units</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(active.key_formulas ?? []).map((f: { name?: string; formula_name?: string; formula?: string; latex?: string; unit?: string; units?: string }, i: number) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-2xl"
                          style={{
                            background: 'var(--dp-color-surface-warm)',
                            boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.7), inset -2px -2px 4px rgba(56,49,57,0.08)',
                          }}
                        >
                          <p className="text-[10px] uppercase font-bold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                            {f.name || f.formula_name}
                          </p>
                          <p className="font-bold text-sm my-0.5" style={{ color: 'var(--dp-color-ink)' }}>
                            {f.formula}
                          </p>
                          {f.units && (
                            <p className="text-[10px]" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                              {f.units}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
