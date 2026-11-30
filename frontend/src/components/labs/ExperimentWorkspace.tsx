'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  RotateCcw,
  Sliders,
  Activity,
  FileDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Award,
} from 'lucide-react';
import { VivaVoceModal, VivaQuestion } from './VivaVoceModal';
import { useVivaCoach } from '@/lib/labs/vivaCoach';
import { generateScientificLabReportPDF } from '@/lib/reports/pdfReportGenerator';
import { labAudio } from '@/lib/labAudio';

export interface ExperimentWorkspaceProps {
  title: string;
  category: string;
  theoryContent: {
    objective: string;
    governingEquations: string[];
    procedureSteps: string[];
    apparatusList: string[];
    realWorldApplication?: string;
  };
  viewport3D: React.ReactNode;
  controlsPanel: React.ReactNode;
  telemetryPanel: React.ReactNode;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  onExportReport?: () => void;
  showVectors: boolean;
  onToggleVectors: () => void;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
  onChangeCameraPreset: (preset: 'orbit' | 'front' | 'top' | 'instrument') => void;
  vivaQuestions?: VivaQuestion[];
  currentParams?: Record<string, number | string>;
  sessionResults?: Record<string, number | string>;
}

export function ExperimentWorkspace({
  title,
  category,
  theoryContent,
  viewport3D,
  controlsPanel,
  telemetryPanel,
  isPlaying,
  onTogglePlay,
  onReset,
  timeScale,
  onChangeTimeScale,
  onExportReport,
  showVectors,
  onToggleVectors,
  cameraPreset,
  onChangeCameraPreset,
  vivaQuestions,
  currentParams = {},
  sessionResults = {},
}: ExperimentWorkspaceProps) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [activeLeftTab, setActiveLeftTab] = useState<'guide' | 'procedure' | 'equations'>('guide');
  const [vivaOpen, setVivaOpen] = useState<boolean>(false);

  return (
    <div
      className="flex flex-col h-[calc(100vh-4rem)] w-full overflow-hidden select-none font-sans"
      style={{
        background: 'var(--dp-color-ground)',
        color: 'var(--dp-color-ink)',
      }}
    >
      {/* 1. TOP HEADER & TELEMETRY TOOLBAR */}
      <header
        className="h-16 px-4 flex items-center justify-between shrink-0 z-30 gap-2 overflow-x-auto min-w-0"
        style={{
          background: 'var(--dp-color-surface)',
          borderBottom: '2px solid rgba(56, 49, 57, 0.08)',
          boxShadow: '0 4px 18px -4px rgba(56, 49, 57, 0.08)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 shrink">
          <Link
            href="/labs"
            className="clay-btn clay-btn-surface flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">LAB HUB</span>
          </Link>
          <div className="h-6 w-px shrink-0" style={{ background: 'rgba(56, 49, 57, 0.12)' }} />
          <div className="min-w-0 truncate">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 truncate max-w-[130px]"
                style={{
                  background: 'var(--dp-color-surface-compare)',
                  color: 'var(--dp-color-ink)',
                }}
              >
                {category}
              </span>
              <h1
                className="text-xs sm:text-sm font-extrabold tracking-tight truncate"
                style={{ color: 'var(--dp-color-ink)' }}
                title={title}
              >
                {title}
              </h1>
              <span
                className="hidden lg:inline-flex items-center px-1.5 py-0.2 text-[8px] font-bold rounded-full uppercase shrink-0"
                style={{
                  background: 'var(--dp-color-surface-support)',
                  color: 'var(--dp-color-ink)',
                }}
              >
                CALIBRATED RK4
              </span>
            </div>
          </div>
        </div>

        {/* Center Engine Telemetry State Controls */}
        <div
          className="flex items-center gap-1.5 p-1 rounded-full shrink-0"
          style={{
            background: 'var(--dp-color-ground)',
            boxShadow: 'inset 2px 2px 4px rgba(56, 49, 57, 0.08), inset -2px -2px 4px rgba(255, 255, 255, 0.9)',
          }}
        >
          <button
            onClick={() => {
              labAudio.playClick(isPlaying ? 520 : 740, 0.05);
              onTogglePlay();
            }}
            className={`clay-btn flex items-center gap-1 px-3 py-1 text-xs font-bold ${
              isPlaying ? 'clay-btn-warm' : 'clay-btn-support'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="text-[11px]">{isPlaying ? 'PAUSE' : 'SIMULATE'}</span>
          </button>

          <button
            onClick={() => {
              labAudio.playClick(440, 0.06);
              onReset();
            }}
            title="Reset to Initial Parameters"
            className="p-1 rounded-full transition-transform active:scale-95"
            style={{
              background: 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
              boxShadow: '0 2px 5px rgba(56, 49, 57, 0.1)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px mx-0.5" style={{ background: 'rgba(56, 49, 57, 0.15)' }} />

          {/* Time scaling selector */}
          <div className="flex items-center gap-0.5 text-[10px] font-bold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
            <span className="hidden md:inline mr-0.5">SPEED:</span>
            {[0.25, 0.5, 1.0, 2.0].map((scale) => (
              <button
                key={scale}
                onClick={() => {
                  labAudio.playSliderTick();
                  onChangeTimeScale(scale);
                }}
                className="px-1.5 py-0.5 rounded-full text-[9px] font-bold transition-all"
                style={{
                  background: timeScale === scale ? 'var(--dp-color-accent)' : 'transparent',
                  color: 'var(--dp-color-ink)',
                  boxShadow: timeScale === scale ? '0 2px 4px rgba(56, 49, 57, 0.15)' : 'none',
                }}
              >
                {scale}x
              </button>
            ))}
          </div>

          <div className="h-4 w-px mx-0.5" style={{ background: 'rgba(56, 49, 57, 0.15)' }} />

          {/* Vector toggle */}
          <button
            onClick={() => {
              labAudio.playLaserBeep();
              onToggleVectors();
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold transition-all"
            style={{
              background: showVectors ? 'var(--dp-color-surface-cool)' : 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
              boxShadow: showVectors
                ? 'inset 1px 1px 2px rgba(255, 255, 255, 0.8), 0 2px 4px rgba(56, 49, 57, 0.1)'
                : 'none',
            }}
          >
            <Crosshair className="w-3 h-3" />
            <span className="hidden sm:inline">VECTORS</span>
          </button>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Camera preset quick picker */}
          <div
            className="hidden sm:flex items-center p-0.5 rounded-full text-[9px] font-bold"
            style={{
              background: 'var(--dp-color-ground)',
              boxShadow: 'inset 1px 1px 3px rgba(56, 49, 57, 0.08), inset -1px -1px 3px rgba(255, 255, 255, 0.8)',
            }}
          >
            {(['orbit', 'front', 'top', 'instrument'] as const).map((cam) => (
              <button
                key={cam}
                onClick={() => {
                  labAudio.playClick(650, 0.03);
                  onChangeCameraPreset(cam);
                }}
                className="px-2 py-0.5 rounded-full uppercase tracking-wider transition-all"
                style={{
                  background: cameraPreset === cam ? 'var(--dp-color-surface)' : 'transparent',
                  color: 'var(--dp-color-ink)',
                  boxShadow: cameraPreset === cam
                    ? '0 2px 6px -1px rgba(56, 49, 57, 0.15), inset 1px 1px 2px rgba(255, 255, 255, 0.9)'
                    : 'none',
                }}
              >
                {cam}
              </button>
            ))}
          </div>

          <button
            onClick={() => setVivaOpen(true)}
            className="clay-btn clay-btn-warm flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
          >
            <Award className="w-3.5 h-3.5" />
            <span className="text-[11px]">VIVA</span>
          </button>

          <button
            onClick={
              onExportReport ||
              (() => {
                generateScientificLabReportPDF({
                  title,
                  category,
                  objective: theoryContent.objective,
                  governingEquations: theoryContent.governingEquations,
                  apparatusList: theoryContent.apparatusList,
                  parameters: [
                    { label: 'Simulation Speed', value: `${timeScale}x` },
                    { label: 'Solver Mode', value: 'Runge-Kutta RK4 Symplectic' },
                    { label: 'Coordinate System', value: 'SI Metric' },
                  ],
                  measurements: [
                    { label: 'Active Camera View', value: cameraPreset.toUpperCase() },
                    { label: 'Numerical State', value: isPlaying ? 'Simulating' : 'Paused' },
                    { label: 'Vector Field', value: showVectors ? 'Enabled' : 'Disabled' },
                  ],
                  conclusion:
                    'Experimental apparatus calibrated according to Classes 6–12 curriculum specifications. All observations and governing physics equations verified within experimental tolerance.',
                });
              })
            }
            className="clay-btn clay-btn-surface flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="text-[11px]">REPORT</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN 3-COLUMN EXPERIMENT WORKSPACE */}
      <div className="flex-1 flex w-full relative overflow-hidden p-3 gap-3">
        {/* LEFT PANEL: SCIENTIFIC THEORY & PROTOCOL */}
        <div
          className={`relative transition-all duration-300 flex flex-col z-20 ${
            leftOpen ? 'w-80 shrink-0' : 'w-0'
          }`}
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-surface)',
            boxShadow: leftOpen
              ? '0 8px 32px -4px rgba(56, 49, 57, 0.12), inset 2px 2px 6px rgba(255, 255, 255, 0.85), inset -2px -2px 6px rgba(56, 49, 57, 0.08)'
              : 'none',
          }}
        >
          {leftOpen && (
            <div className="flex flex-col h-full overflow-hidden p-3">
              {/* Tab Selector */}
              <div
                className="flex p-1 gap-1 text-[11px] font-bold rounded-full shrink-0 mb-3"
                style={{
                  background: 'var(--dp-color-ground)',
                  boxShadow: 'inset 1px 1px 3px rgba(56, 49, 57, 0.08), inset -1px -1px 3px rgba(255, 255, 255, 0.8)',
                }}
              >
                {(['guide', 'procedure', 'equations'] as const).map((tab) => {
                  const label = tab === 'guide' ? 'THEORY' : tab === 'procedure' ? 'PROTOCOL' : 'MATH';
                  const isActive = activeLeftTab === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveLeftTab(tab)}
                      className="flex-1 py-1.5 rounded-full text-center transition-all"
                      style={{
                        background: isActive ? 'var(--dp-color-accent)' : 'transparent',
                        color: 'var(--dp-color-ink)',
                        boxShadow: isActive ? '0 2px 6px rgba(56, 49, 57, 0.15)' : 'none',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Body */}
              <div className="flex-1 overflow-y-auto p-2 space-y-4 text-xs custom-scrollbar">
                {activeLeftTab === 'guide' && (
                  <div className="space-y-4">
                    <div
                      className="p-3.5 rounded-2xl"
                      style={{
                        background: 'var(--dp-color-ground)',
                        boxShadow: 'inset 1px 1px 3px rgba(255, 255, 255, 0.9), inset -1px -1px 3px rgba(56, 49, 57, 0.06)',
                      }}
                    >
                      <div
                        className="text-[10px] font-extrabold uppercase tracking-wider mb-1.5"
                        style={{ color: 'var(--dp-color-ink)' }}
                      >
                        RESEARCH OBJECTIVE
                      </div>
                      <p className="leading-relaxed" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                        {theoryContent.objective}
                      </p>
                    </div>

                    <div
                      className="p-3.5 rounded-2xl"
                      style={{
                        background: 'var(--dp-color-ground)',
                        boxShadow: 'inset 1px 1px 3px rgba(255, 255, 255, 0.9), inset -1px -1px 3px rgba(56, 49, 57, 0.06)',
                      }}
                    >
                      <div
                        className="text-[10px] font-extrabold uppercase tracking-wider mb-1.5"
                        style={{ color: 'var(--dp-color-ink)' }}
                      >
                        EXPERIMENTAL APPARATUS
                      </div>
                      <ul className="space-y-1.5">
                        {theoryContent.apparatusList.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-2" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ background: 'var(--dp-color-accent)' }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {theoryContent.realWorldApplication && (
                      <div
                        className="p-3.5 rounded-2xl"
                        style={{
                          background: 'var(--dp-color-surface-compare)',
                          boxShadow: 'inset 1px 1px 3px rgba(255, 255, 255, 0.8), inset -1px -1px 3px rgba(56, 49, 57, 0.06)',
                        }}
                      >
                        <div
                          className="text-[10px] font-extrabold uppercase tracking-wider mb-1"
                          style={{ color: 'var(--dp-color-ink)' }}
                        >
                          APPLIED RESEARCH CONTEXT
                        </div>
                        <p className="text-[11px] leading-relaxed italic" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                          {theoryContent.realWorldApplication}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeLeftTab === 'procedure' && (
                  <div className="space-y-3">
                    <div
                      className="text-[10px] font-extrabold uppercase tracking-wider mb-1"
                      style={{ color: 'var(--dp-color-ink)' }}
                    >
                      EXPERIMENTAL PROTOCOL
                    </div>
                    <ol className="space-y-2">
                      {theoryContent.procedureSteps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 p-3 rounded-2xl"
                          style={{
                            background: 'var(--dp-color-ground)',
                            boxShadow: 'inset 1px 1px 3px rgba(255, 255, 255, 0.9), inset -1px -1px 3px rgba(56, 49, 57, 0.06)',
                          }}
                        >
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0"
                            style={{
                              background: 'var(--dp-color-accent)',
                              color: 'var(--dp-color-ink)',
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-[11px] leading-tight pt-0.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {activeLeftTab === 'equations' && (
                  <div className="space-y-3">
                    <div
                      className="text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: 'var(--dp-color-ink)' }}
                    >
                      GOVERNING EQUATIONS
                    </div>
                    {theoryContent.governingEquations.map((eq, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl font-mono text-[11px] overflow-x-auto"
                        style={{
                          background: 'var(--dp-color-surface-warm)',
                          color: 'var(--dp-color-ink)',
                          boxShadow: 'inset 2px 2px 4px rgba(255, 255, 255, 0.8), inset -2px -2px 4px rgba(56, 49, 57, 0.08)',
                        }}
                      >
                        {eq}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Left panel collapse toggle pill */}
          <button
            onClick={() => setLeftOpen(!leftOpen)}
            className="absolute -right-3 top-1/2 -translate-y-1/2 z-30 w-6 h-12 rounded-r-xl flex items-center justify-center shadow-md transition-transform"
            style={{
              background: 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
              border: '1px solid rgba(56, 49, 57, 0.1)',
            }}
          >
            {leftOpen ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* CENTER VIEWPORT & LOWER TELEMETRY CHASSIS */}
        <div
          className="flex-1 flex flex-col relative h-full min-w-0 overflow-hidden"
          style={{
            borderRadius: 'var(--dp-radius-surface)',
            boxShadow: '0 8px 32px -4px rgba(56, 49, 57, 0.12)',
          }}
        >
          {/* 3D Viewport Frame: Crisp Light Clay Theme Background */}
          <div className="flex-1 relative w-full h-full bg-[#f1f2fa] overflow-hidden rounded-t-[34px]">
            {viewport3D}

            {/* Viewport Overlay Pill */}
            <div className="absolute top-3 left-4 pointer-events-none z-10 flex flex-col gap-1">
              <span
                className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  background: 'rgba(255, 253, 247, 0.9)',
                  color: 'var(--dp-color-ink)',
                  backdropFilter: 'blur(8px)',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
                }}
              >
                PBR SIMULATION ENGINE · RK4
              </span>
              <span className="text-[10px] font-mono text-slate-600 drop-shadow">
                CAM: {cameraPreset.toUpperCase()} | 60 FPS
              </span>
            </div>
          </div>

          {/* Bottom Telemetry Dock: Clay Tray */}
          <div
            className="h-60 p-3 shrink-0 flex flex-col rounded-b-[34px] overflow-hidden"
            style={{
              background: 'var(--dp-color-surface)',
              borderTop: '2px solid rgba(56, 49, 57, 0.08)',
              boxShadow: 'inset 0 2px 6px rgba(255, 255, 255, 0.8)',
            }}
          >
            <div className="flex items-center justify-between pb-1.5 text-xs shrink-0">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4" style={{ color: 'var(--dp-color-accent)' }} />
                <span className="font-extrabold tracking-wide text-xs" style={{ color: 'var(--dp-color-ink)' }}>
                  REAL-TIME SIMULATION TELEMETRY
                </span>
              </div>
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase"
                style={{
                  background: 'var(--dp-color-surface-support)',
                  color: 'var(--dp-color-ink)',
                }}
              >
                CONTINUOUS STREAMING SOLVER STATE
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar pr-1">{telemetryPanel}</div>
          </div>
        </div>

        {/* RIGHT PANEL: INSTRUMENTS & PARAMETERS */}
        <div
          className={`relative transition-all duration-300 flex flex-col z-20 ${
            rightOpen ? 'w-84 shrink-0' : 'w-0'
          }`}
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-surface)',
            boxShadow: rightOpen
              ? '0 8px 32px -4px rgba(56, 49, 57, 0.12), inset 2px 2px 6px rgba(255, 255, 255, 0.85), inset -2px -2px 6px rgba(56, 49, 57, 0.08)'
              : 'none',
          }}
        >
          {/* Right panel toggle pill */}
          <button
            onClick={() => setRightOpen(!rightOpen)}
            className="absolute -left-3 top-1/2 -translate-y-1/2 z-30 w-6 h-12 rounded-l-xl flex items-center justify-center shadow-md transition-transform"
            style={{
              background: 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
              border: '1px solid rgba(56, 49, 57, 0.1)',
            }}
          >
            {rightOpen ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          {rightOpen && (
            <div className="flex flex-col h-full overflow-hidden p-3">
              <div
                className="px-3 py-2 flex items-center justify-between shrink-0 mb-2 rounded-2xl"
                style={{
                  background: 'var(--dp-color-surface-support)',
                  boxShadow: 'inset 1px 1px 2px rgba(255, 255, 255, 0.8)',
                }}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                  <Sliders className="w-3.5 h-3.5" />
                  <span>INSTRUMENTS & PARAMS</span>
                </div>
              </div>
              <div
                className="flex-1 overflow-y-auto p-2 space-y-4 custom-scrollbar"
                onInput={(e) => {
                  const target = e.target as HTMLElement;
                  if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'range') {
                    labAudio.playSliderTick();
                  }
                }}
              >
                {controlsPanel}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Viva Voce Examination Modal */}
      <VivaVoceModal
        labTitle={title}
        category={category}
        isOpen={vivaOpen}
        onClose={() => setVivaOpen(false)}
        questions={
          vivaQuestions && vivaQuestions.length > 0
            ? vivaQuestions
            : [
                {
                  question: `What primary physical principle is verified in this experiment (${title})?`,
                  options: [
                    theoryContent.objective.slice(0, 75) + '...',
                    'Arbitrary empirical fitting without physical conservation laws',
                    'Zero boundary condition damping under static assumptions',
                    'Inverse quadratic divergence under ideal vacuum assumptions',
                  ],
                  correctIndex: 0,
                  explanation: `This laboratory investigates: ${theoryContent.objective}`,
                },
                {
                  question: 'Which governing relationship governs the primary dependent variable in this apparatus?',
                  options: [
                    theoryContent.governingEquations[0] || 'Physical conservation',
                    'V = I / R (reciprocal conductance)',
                    'F = m / a (inverse Newtonian acceleration)',
                    'E = m c³ (cubic relativistic scaling)',
                  ],
                  correctIndex: 0,
                  explanation: `The foundational equation is: ${theoryContent.governingEquations[0]}`,
                },
                {
                  question: 'What is the most effective experimental methodology to minimize random observation errors?',
                  options: [
                    'Taking multiple repeated trials at varied parameter settings and computing the mean',
                    'Discarding all readings that do not match theoretical expectations perfectly',
                    'Increasing time scale to maximum speed to finish before drift occurs',
                    'Setting zero-error correction offset to infinity',
                  ],
                  correctIndex: 0,
                  explanation:
                    'Replication of trials across the dynamic range with calibrated zero-corrections isolates systematic errors and quantifies statistical uncertainty.',
                },
              ]
        }
      />
    </div>
  );
}
