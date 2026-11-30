'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Electrostatics3DViewport } from '@/components/labs/Electrostatics3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { coulombForce, PHYSICS_CONSTANTS } from '@/lib/physics';
import { Zap, Gauge, Plus, ArrowRight } from 'lucide-react';

export default function ElectrostaticsLabPage() {
  // Parameters
  const [q1, setQ1] = useState<number>(5.0); // microCoulombs
  const [q2, setQ2] = useState<number>(-5.0); // microCoulombs
  const [distance, setDistance] = useState<number>(3.0); // meters
  const [dielectricConst, setDielectricConst] = useState<number>(1.0); // vacuum = 1.0

  // Playback & UI state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Compute Coulomb Force & Field
  const result = useMemo(() => {
    return coulombForce(q1, q2, distance, dielectricConst);
  }, [q1, q2, distance, dielectricConst]);

  // Generate synthetic distance sweep for telemetry chart (F vs r and V vs r)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    const kEff = PHYSICS_CONSTANTS.k_e / dielectricConst;
    const q1C = q1 * 1e-6;
    const q2C = q2 * 1e-6;

    for (let r = 0.5; r <= 8.0; r += 0.25) {
      const f = (kEff * Math.abs(q1C * q2C)) / (r * r);
      const v = (kEff * (q1C + q2C)) / r;
      points.push({
        t: Number(r.toFixed(2)),
        force: Number(f.toFixed(2)),
        potential: Number((v / 1000).toFixed(1)), // in kV
      });
    }
    return points;
  }, [q1, q2, dielectricConst]);

  const isAttractive = q1 * q2 < 0;

  return (
    <ExperimentWorkspace
      title="Coulomb Force & 3D Electrostatic Fields"
      category="Electromagnetism Research Lab"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setQ1(5.0);
        setQ2(-5.0);
        setDistance(3.0);
        setDielectricConst(1.0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Quantify the electrostatic inverse-square Coulomb force between two point charges in various dielectric media. Visualize 3D volumetric electric field lines and equipotential geometries.',
        governingEquations: [
          'Coulomb’s Law: F = (1 / 4πε₀εᵣ) · (|q₁·q₂| / r²)',
          'Electric field of point charge: E = (1 / 4πε₀εᵣ) · (q / r²)',
          'Electric potential: V = (1 / 4πε₀εᵣ) · (q / r)',
          'Electrostatic potential energy: U = (1 / 4πε₀εᵣ) · (q₁·q₂ / r)',
          'Permittivity of free space: ε₀ = 8.854 × 10⁻¹² C²/(N·m²)',
        ],
        procedureSteps: [
          'Adjust charge magnitudes q₁ and q₂ and note the attraction vs repulsion transition across polarity changes.',
          'Vary separation distance (r) from 0.5m to 8.0m to verify the strict 1/r² quadratic force fall-off on the live curve.',
          'Switch the dielectric medium from Vacuum (εᵣ = 1.0) to Water (εᵣ = 80.4) to observe dielectric force attenuation.',
          'Inspect the volumetric field tubes bending between charges in the interactive 3D viewport.',
        ],
        apparatusList: [
          'High-voltage electrostatic charge generator (Van de Graaff)',
          'Torsion balance with optical deflection mirror',
          'Faraday ice pail and electrometer',
          'Dielectric medium fluid immersion chamber',
        ],
        realWorldApplication:
          'Semiconductor transistor gate insulation, ink-jet printer droplet steering, electrostatic precipitators in power plants, and molecular protein folding bonds.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 10, 0.1]
                : cameraPreset === 'front'
                ? [0, 0, 10]
                : [4, 4, 7],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Electrostatics3DViewport
            q1={q1}
            q2={q2}
            distance={distance}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Polarity Quick Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block mb-2">
              POLARITY CONFIGURATION
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <button
                onClick={() => {
                  setQ1(5.0);
                  setQ2(-5.0);
                }}
                className={`p-2 rounded border transition-colors ${
                  isAttractive
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                ATTRACTIVE (+ / -)
              </button>
              <button
                onClick={() => {
                  setQ1(5.0);
                  setQ2(5.0);
                }}
                className={`p-2 rounded border transition-colors ${
                  !isAttractive
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                REPULSIVE (+ / +)
              </button>
            </div>
          </div>

          {/* Dielectric Medium Selector */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              DIELECTRIC MEDIUM (εᵣ)
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                { name: 'Vacuum / Air', eps: 1.0 },
                { name: 'Teflon', eps: 2.1 },
                { name: 'Pyrex Glass', eps: 4.5 },
                { name: 'Water', eps: 80.4 },
              ].map((m) => (
                <button
                  key={m.name}
                  onClick={() => setDielectricConst(m.eps)}
                  className={`p-1.5 rounded border transition-colors ${
                    dielectricConst === m.eps
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {m.name} ({m.eps})
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Charge 1 (q₁)</span>
                <span className={q1 >= 0 ? 'text-blue-600 font-bold' : 'text-rose-400 font-bold'}>
                  {q1 > 0 ? `+${q1.toFixed(1)}` : q1.toFixed(1)} μC
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="0.5"
                value={q1}
                onChange={(e) => setQ1(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Charge 2 (q₂)</span>
                <span className={q2 >= 0 ? 'text-blue-600 font-bold' : 'text-rose-400 font-bold'}>
                  {q2 > 0 ? `+${q2.toFixed(1)}` : q2.toFixed(1)} μC
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="0.5"
                value={q2}
                onChange={(e) => setQ2(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Separation Distance (r)</span>
                <span className="text-blue-600 font-bold">{distance.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="8.0"
                step="0.1"
                value={distance}
                onChange={(e) => setDistance(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Sensor Readouts */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              ELECTROSTATIC TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">COULOMB FORCE (F)</span>
                <span className="text-blue-700 font-bold text-sm">
                  {result.force > 1000
                    ? `${(result.force / 1000).toFixed(2)} kN`
                    : `${result.force.toFixed(2)} N`}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">FORCE NATURE</span>
                <span
                  className={`font-bold text-sm ${
                    result.type === 'attractive' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {result.type.toUpperCase()}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MIDPOINT FIELD E</span>
                <span className="text-purple-600 font-bold text-sm">
                  {(result.fieldAtMidpoint / 1000).toFixed(1)} kN/C
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">POTENTIAL ENERGY U</span>
                <span className="text-amber-600 font-bold text-sm">
                  {result.potential.toFixed(3)} J
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="INVERSE-SQUARE FORCE PROFILE F(r)"
            data={chartData}
            height={130}
            series={[{ key: 'force', label: 'Coulomb Force (N)', color: '#00f5d4' }]}
            xLabel="Distance r (m)"
          />
          <RealtimeTelemetryChart
            title="ELECTRIC POTENTIAL PROFILE V(r)"
            data={chartData}
            height={130}
            series={[{ key: 'potential', label: 'Potential (kV)', color: '#a855f7' }]}
            xLabel="Distance r (m)"
          />
        </div>
      }
    />
  );
}
