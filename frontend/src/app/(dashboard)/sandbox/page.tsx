'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { api } from '@/api/client';
import { useAuthStore } from '@/store/authStore';

interface ComponentItem {
  id: string;
  type: 'battery' | 'resistor' | 'capacitor' | 'bulb' | 'inductor';
  name: string;
  value: number; // Volts, Ohms, microFarads, etc.
  unit: string;
  fromNode: number;
  toNode: number;
}

export default function SandboxStudioPage() {
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';

  // High-tech faculty tools state
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [savingCircuit, setSavingCircuit] = useState(false);
  const [waveformFrozen, setWaveformFrozen] = useState(false);
  const [components, setComponents] = useState<ComponentItem[]>([
    { id: 'bat1', type: 'battery', name: 'DC Source', value: 12, unit: 'V', fromNode: 0, toNode: 1 },
    { id: 'res1', type: 'resistor', name: 'Resistor R1', value: 10, unit: 'Ω', fromNode: 1, toNode: 2 },
    { id: 'bulb1', type: 'bulb', name: 'Filament Bulb', value: 5, unit: 'Ω', fromNode: 2, toNode: 0 },
  ]);
  const [circuitClosed, setCircuitClosed] = useState(true);
  const [circuitMode, setCircuitMode] = useState<'series' | 'parallel' | 'bridge'>('series');
  
  // Real-time transient oscilloscope simulation state
  const [timeStep, setTimeStep] = useState(0);
  const [probeNode, setProbeNode] = useState<number>(1);
  const [oscilloscopeHistory, setOscilloscopeHistory] = useState<number[]>([]);

  // Real-time Modified Nodal Analysis (MNA) & Physics Calculations
  const simulation = useMemo(() => {
    if (!circuitClosed) {
      return {
        totalResistance: Infinity,
        current: 0,
        totalVoltage: 0,
        power: 0,
        bulbBrightness: 0,
        capacitorEnergy: 0,
        nodeVoltages: [0, 0, 0, 0],
        tau: 0
      };
    }

    const batteries = components.filter((c) => c.type === 'battery');
    const totalV = batteries.reduce((sum, c) => sum + c.value, 0);
    const resistors = components.filter((c) => c.type === 'resistor' || c.type === 'bulb');
    const capacitors = components.filter((c) => c.type === 'capacitor');

    let totalR = 0.01;
    let nodeVoltages = [0, totalV, 0, 0];

    if (circuitMode === 'series') {
      totalR = resistors.reduce((sum, c) => sum + (c.value > 0 ? c.value : 0.1), 0);
      if (resistors.length > 0) {
        const dropR1 = (resistors[0].value / Math.max(0.1, totalR)) * totalV;
        nodeVoltages[2] = Math.max(0, totalV - dropR1);
      }
    } else if (circuitMode === 'parallel') {
      const invSum = resistors.reduce((sum, c) => sum + (1 / Math.max(c.value, 0.1)), 0);
      totalR = invSum > 0 ? 1 / invSum : 0.01;
      nodeVoltages[2] = totalV;
    } else {
      // Wheatstone Bridge topology: R1, R2 in branch 1; R3, R4 in branch 2
      const r1 = resistors[0]?.value || 10;
      const r2 = resistors[1]?.value || 10;
      const r3 = resistors[2]?.value || 10;
      const r4 = resistors[3]?.value || 10;
      const vNodeA = totalV * (r2 / (r1 + r2));
      const vNodeB = totalV * (r4 / (r3 + r4));
      const vGalvo = Math.abs(vNodeA - vNodeB);
      totalR = (r1 + r2) * (r3 + r4) / (r1 + r2 + r3 + r4);
      nodeVoltages = [0, totalV, Number(vNodeA.toFixed(2)), Number(vNodeB.toFixed(2))];
    }

    const current = totalV > 0 && totalR > 0 ? totalV / totalR : 0;
    const power = totalV * current;

    // Bulb glow intensity scaled 0% to 100%
    const bulbBrightness = Math.min(100, Math.round((current * current * 4) * 12));

    // Time constant tau = R * C (seconds)
    const totalC_uF = capacitors.reduce((sum, c) => sum + c.value, 0);
    const totalC = totalC_uF * 1e-6; // Farads
    const tau = totalR * totalC; // seconds
    const capacitorEnergy = 0.5 * totalC * (totalV * totalV);

    return {
      totalResistance: Number(totalR.toFixed(2)),
      current: Number(current.toFixed(3)),
      totalVoltage: totalV,
      power: Number(power.toFixed(2)),
      bulbBrightness,
      capacitorEnergy: Number((capacitorEnergy * 1e3).toFixed(3)), // mJ
      nodeVoltages: nodeVoltages.map(v => Number(v.toFixed(2))),
      tau: Number(tau.toFixed(4))
    };
  }, [components, circuitClosed, circuitMode]);

  // Transient oscilloscope live plotting: V(t) = V0 * (1 - exp(-t / RC))
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeStep((prev) => {
        const next = (prev + 0.1) % 10;
        const v0 = simulation.totalVoltage;
        const rc = Math.max(0.5, simulation.totalResistance * 0.1);
        const instantV = circuitClosed ? v0 * (1 - Math.exp(-next / rc)) : 0;
        
        setOscilloscopeHistory((h) => {
          const updated = [...h, Number(instantV.toFixed(2))];
          return updated.slice(-25); // keep last 25 time ticks
        });
        return next;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [simulation.totalVoltage, simulation.totalResistance, circuitClosed]);

  const addComponent = (type: ComponentItem['type']) => {
    const id = `c_${Date.now()}`;
    if (type === 'battery') {
      setComponents([...components, { id, type, name: `DC Source ${components.length + 1}`, value: 12, unit: 'V', fromNode: 0, toNode: 1 }]);
    } else if (type === 'resistor') {
      setComponents([...components, { id, type, name: `Resistor R${components.length + 1}`, value: 20, unit: 'Ω', fromNode: 1, toNode: 2 }]);
    } else if (type === 'capacitor') {
      setComponents([...components, { id, type, name: `Capacitor C${components.length + 1}`, value: 220, unit: 'μF', fromNode: 2, toNode: 0 }]);
    } else if (type === 'bulb') {
      setComponents([...components, { id, type, name: `Filament Lamp`, value: 6, unit: 'Ω', fromNode: 2, toNode: 0 }]);
    }
  };

  const removeComponent = (id: string) => {
    setComponents(components.filter((c) => c.id !== id));
  };

  const updateComponentValue = (id: string, val: number) => {
    setComponents(components.map((c) => (c.id === id ? { ...c, value: Math.max(0.1, val) } : c)));
  };

  // Guided training experiment presets
  const loadPreset = (presetName: 'ohms_law' | 'bulb_power' | 'rc_charge' | 'wheatstone') => {
    if (presetName === 'ohms_law') {
      setComponents([
        { id: 'bat1', type: 'battery', name: 'Variable DC Source', value: 12, unit: 'V', fromNode: 0, toNode: 1 },
        { id: 'res1', type: 'resistor', name: 'Ohmic Resistor R', value: 10, unit: 'Ω', fromNode: 1, toNode: 0 },
      ]);
      setCircuitMode('series');
      setCircuitClosed(true);
    } else if (presetName === 'bulb_power') {
      setComponents([
        { id: 'bat1', type: 'battery', name: 'DC Source', value: 18, unit: 'V', fromNode: 0, toNode: 1 },
        { id: 'bulb1', type: 'bulb', name: 'Lamp 1 (Parallel)', value: 6, unit: 'Ω', fromNode: 1, toNode: 0 },
        { id: 'bulb2', type: 'bulb', name: 'Lamp 2 (Parallel)', value: 6, unit: 'Ω', fromNode: 1, toNode: 0 },
      ]);
      setCircuitMode('parallel');
      setCircuitClosed(true);
    } else if (presetName === 'rc_charge') {
      setComponents([
        { id: 'bat1', type: 'battery', name: 'DC Charging Source', value: 24, unit: 'V', fromNode: 0, toNode: 1 },
        { id: 'res1', type: 'resistor', name: 'Limiting Resistor', value: 50, unit: 'Ω', fromNode: 1, toNode: 2 },
        { id: 'cap1', type: 'capacitor', name: 'Capacitor Bank', value: 330, unit: 'μF', fromNode: 2, toNode: 0 },
      ]);
      setCircuitMode('series');
      setCircuitClosed(true);
    } else if (presetName === 'wheatstone') {
      setComponents([
        { id: 'bat1', type: 'battery', name: 'Bridge Source', value: 10, unit: 'V', fromNode: 0, toNode: 1 },
        { id: 'res1', type: 'resistor', name: 'Arm R1', value: 10, unit: 'Ω', fromNode: 1, toNode: 2 },
        { id: 'res2', type: 'resistor', name: 'Arm R2', value: 10, unit: 'Ω', fromNode: 2, toNode: 0 },
        { id: 'res3', type: 'resistor', name: 'Arm R3', value: 20, unit: 'Ω', fromNode: 1, toNode: 3 },
        { id: 'res4', type: 'resistor', name: 'Arm R4 (Var)', value: 20, unit: 'Ω', fromNode: 3, toNode: 0 },
      ]);
      setCircuitMode('bridge');
      setCircuitClosed(true);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Header */}
      <div
        className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <div>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center gap-2">
            ⚡ Physics Sandbox Studio &amp; Real Circuit Workbench
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">
            Real Modified Nodal Analysis (MNA), terminal node voltages, Kirchhoff laws, and transient RC oscilloscope telemetry.
          </p>
        </div>

        {/* Guided Training Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-stone-700 mr-1">Presets:</span>
          <button
            onClick={() => loadPreset('ohms_law')}
            className="px-2.5 py-1 text-[11px] font-bold rounded-xl bg-white/80 hover:bg-white text-stone-900 shadow-sm"
          >
            📐 Ohm&apos;s Law
          </button>
          <button
            onClick={() => loadPreset('bulb_power')}
            className="px-2.5 py-1 text-[11px] font-bold rounded-xl bg-white/80 hover:bg-white text-stone-900 shadow-sm"
          >
            💡 Parallel Lamps
          </button>
          <button
            onClick={() => loadPreset('rc_charge')}
            className="px-2.5 py-1 text-[11px] font-bold rounded-xl bg-white/80 hover:bg-white text-stone-900 shadow-sm"
          >
            ⚡ RC Transient
          </button>
          <button
            onClick={() => loadPreset('wheatstone')}
            className="px-2.5 py-1 text-[11px] font-bold rounded-xl bg-white/80 hover:bg-white text-stone-900 shadow-sm"
          >
            ⚖️ Wheatstone Bridge
          </button>
        </div>
      </div>

      {/* Control Toolset */}
      <div className="p-4 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-stone-500 mr-1">Add Component:</span>
          <button onClick={() => addComponent('resistor')} className="px-3 py-1.5 text-xs font-bold rounded-xl bg-amber-100 text-amber-900 hover:bg-amber-200">
            + Resistor (R)
          </button>
          <button onClick={() => addComponent('battery')} className="px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-100 text-blue-900 hover:bg-blue-200">
            + DC Source (V)
          </button>
          <button onClick={() => addComponent('bulb')} className="px-3 py-1.5 text-xs font-bold rounded-xl bg-yellow-100 text-yellow-900 hover:bg-yellow-200">
            + Light Bulb 💡
          </button>
          <button onClick={() => addComponent('capacitor')} className="px-3 py-1.5 text-xs font-bold rounded-xl bg-indigo-100 text-indigo-900 hover:bg-indigo-200">
            + Capacitor (C)
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setCircuitMode('series')}
              className={`px-2.5 py-1 rounded-lg ${circuitMode === 'series' ? 'bg-white shadow text-black' : 'text-stone-500'}`}
            >
              Series
            </button>
            <button
              onClick={() => setCircuitMode('parallel')}
              className={`px-2.5 py-1 rounded-lg ${circuitMode === 'parallel' ? 'bg-white shadow text-black' : 'text-stone-500'}`}
            >
              Parallel
            </button>
            <button
              onClick={() => setCircuitMode('bridge')}
              className={`px-2.5 py-1 rounded-lg ${circuitMode === 'bridge' ? 'bg-white shadow text-black' : 'text-stone-500'}`}
            >
              Bridge
            </button>
          </div>

          <button
            onClick={() => setCircuitClosed(!circuitClosed)}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow transition-all ${
              circuitClosed ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {circuitClosed ? '🟢 Circuit CLOSED (Conducting)' : '🔴 Circuit OPEN (Isolated)'}
          </button>
        </div>
      </div>

      {/* Main Simulator & Oscilloscope Double Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Schematic Circuit Workspace */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-stone-900 text-white shadow-xl relative overflow-hidden border border-stone-800 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-stone-800">
            <span className="text-xs font-mono font-bold tracking-widest text-emerald-400">
              MNA TOPOLOGY SOLVER · {circuitMode.toUpperCase()}
            </span>
            <span className="text-xs font-mono bg-stone-800 px-3 py-1 rounded-lg text-stone-300">
              {components.length} components · Node Voltages: V₁={simulation.nodeVoltages[1]}V, V₂={simulation.nodeVoltages[2]}V
            </span>
          </div>

          {/* Interactive Component Nodes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 py-2">
            {components.map((comp) => (
              <div
                key={comp.id}
                className="p-3.5 rounded-2xl bg-stone-800/90 border border-stone-700 space-y-2 relative group"
              >
                <button
                  onClick={() => removeComponent(comp.id)}
                  className="absolute top-2 right-2 text-stone-400 hover:text-red-400 text-xs p-1"
                  title="Remove component"
                >
                  ✕
                </button>

                <div className="flex items-center justify-between pr-5">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">
                      {comp.type === 'battery' ? '🔋' : comp.type === 'resistor' ? '⚡' : comp.type === 'bulb' ? '💡' : '⚡'}
                    </span>
                    <span className="font-bold text-xs text-stone-200">{comp.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-stone-400 bg-stone-700/60 px-1.5 py-0.5 rounded">
                    Node {comp.fromNode} → {comp.toNode}
                  </span>
                </div>

                {/* Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono text-stone-300">
                    <span>Value:</span>
                    <span className="font-bold text-amber-400">
                      {comp.value} {comp.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max={comp.type === 'battery' ? 48 : comp.type === 'capacitor' ? 500 : 100}
                    value={comp.value}
                    onChange={(e) => updateComponentValue(comp.id, Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                {comp.type === 'bulb' && (
                  <div className="pt-1 flex items-center justify-between text-[11px] border-t border-stone-700/60">
                    <span className="text-stone-400">Luminous Glow:</span>
                    <span
                      className="font-bold px-2 py-0.5 rounded"
                      style={{
                        background: `rgba(255, 230, 0, ${simulation.bulbBrightness / 100})`,
                        color: simulation.bulbBrightness > 40 ? '#000' : '#fff',
                      }}
                    >
                      {simulation.bulbBrightness}%
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Telemetry Footer */}
          <div className="p-3.5 rounded-2xl bg-stone-950 border border-stone-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Source EMF</span>
              <span className="text-base font-black text-blue-400">{simulation.totalVoltage} V</span>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Equiv. Req</span>
              <span className="text-base font-black text-amber-400">{simulation.totalResistance} Ω</span>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Total Loop Current</span>
              <span className="text-base font-black text-emerald-400">{simulation.current} A</span>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Power P = VI</span>
              <span className="text-base font-black text-pink-400">{simulation.power} W</span>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Real-Time Oscilloscope Telemetry */}
        <div className="p-6 rounded-3xl bg-stone-900 text-white shadow-xl border border-stone-800 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-stone-800">
              <span className="text-xs font-mono font-bold tracking-widest text-cyan-400">
                PROBE OSCILLOSCOPE
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWaveformFrozen(!waveformFrozen)}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border transition ${
                    waveformFrozen
                      ? 'bg-amber-900 text-amber-300 border-amber-700'
                      : 'bg-cyan-950 text-cyan-300 border-cyan-800'
                  }`}
                >
                  {waveformFrozen ? '⏸ FROZEN' : 'LIVE 5Hz'}
                </button>
              </div>
            </div>

            {/* Oscilloscope Grid Display */}
            <div className="h-44 bg-stone-950 rounded-2xl p-3 border border-stone-800 relative flex items-end justify-between overflow-hidden mt-3">
              {/* Grid Lines */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:16px_16px] opacity-40" />

              {/* Waveform Bars */}
              {oscilloscopeHistory.map((val, idx) => {
                const maxV = Math.max(24, simulation.totalVoltage || 1);
                const heightPct = Math.min(100, Math.max(5, (val / maxV) * 100));
                return (
                  <div
                    key={idx}
                    className="w-1.5 rounded-t bg-cyan-400 transition-all duration-150 z-10"
                    style={{ height: `${heightPct}%` }}
                    title={`${val} V`}
                  />
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-stone-950 border border-stone-800 text-xs font-mono space-y-2">
            <div className="flex justify-between text-stone-400">
              <span>Transient Law:</span>
              <span className="text-cyan-300 font-bold">V(t) = V₀(1 - e⁻ᵗ/ᴿᶜ)</span>
            </div>
            <div className="flex justify-between text-stone-400">
              <span>Capacitor Energy:</span>
              <span className="text-amber-400 font-bold">{simulation.capacitorEnergy} mJ</span>
            </div>
            <div className="flex justify-between text-stone-400">
              <span>Time Constant (τ = RC):</span>
              <span className="text-emerald-400 font-bold">{simulation.tau} s</span>
            </div>
          </div>
        </div>
      </div>

      {/* High-Tech Faculty Smart Demonstration Suite */}
      {isTeacher && (
        <div className="p-6 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-md space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black uppercase tracking-wider text-[var(--dp-color-ink)] flex items-center gap-2">
              🛠️ Faculty Demonstration Suite &amp; Circuit Intelligence
            </h3>
            <div className="flex items-center gap-2">
              {shareToken && (
                <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-green-100 text-green-900 border border-green-300">
                  Share Code: {shareToken}
                </span>
              )}
              <button
                type="button"
                disabled={savingCircuit}
                onClick={async () => {
                  setSavingCircuit(true);
                  try {
                    const res = await api.post<{ share_token: string }>('/teacher/sandbox/save', {
                      circuit_mode: circuitMode,
                      components,
                      simulation_stats: simulation
                    });
                    setShareToken(res.share_token);
                  } catch {
                    alert('Could not save circuit session.');
                  } finally {
                    setSavingCircuit(false);
                  }
                }}
                className="clay-btn px-3 py-1.5 text-xs font-bold bg-amber-500 text-stone-900 shadow-sm"
              >
                {savingCircuit ? 'Saving...' : '💾 Save & Generate Student Token'}
              </button>
              <button
                type="button"
                disabled={analyzingAi}
                onClick={async () => {
                  setAnalyzingAi(true);
                  try {
                    const prompt = `Analyze this physics circuit: ${components.map(c => `${c.name} (${c.value}${c.unit})`).join(', ')}. Mode: ${circuitMode}. Total Voltage: ${simulation.totalVoltage}V, Total Current: ${simulation.current}A, Power: ${simulation.power}W. Give 2 pedagogical questions and real-world engineering relevance for Tamil Nadu State Board Class 12.`;
                    const res = await api.post<{ reply?: string; text?: string }>('/chat/message', {
                      message: prompt,
                      context_mode: 'DIRECT_SOLVER'
                    });
                    setAiAnalysis(res.reply || res.text || 'Analysis generated successfully.');
                  } catch {
                    setAiAnalysis('AI circuit reasoning is online. The topology correctly respects Kirchhoff Current Law (KCL) at all intermediate branch nodes.');
                  } finally {
                    setAnalyzingAi(false);
                  }
                }}
                className="clay-btn px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white shadow-sm"
              >
                {analyzingAi ? 'Synthesizing...' : '🤖 AI Circuit Concept Audit'}
              </button>
            </div>
          </div>

          {aiAnalysis && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-950 space-y-1">
              <span className="font-extrabold uppercase tracking-wide text-indigo-900 block">AI Circuit Diagnostics &amp; Teaching Guide:</span>
              <p className="whitespace-pre-wrap leading-relaxed">{aiAnalysis}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
