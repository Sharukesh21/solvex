'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Friction3DViewport } from '@/components/labs/Friction3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus } from 'lucide-react';

export default function FrictionLabPage() {
  const [inclineAngleDeg, setInclineAngleDeg] = useState<number>(15);
  const [blockMass, setBlockMass] = useState<number>(2.0); // kg
  const [muStatic, setMuStatic] = useState<number>(0.45);
  const [muKinetic, setMuKinetic] = useState<number>(0.35);
  const [appliedForce, setAppliedForce] = useState<number>(0); // N
  const gravity = 9.81;

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const rad = (inclineAngleDeg * Math.PI) / 180;
  // Normal force N = m * g * cos(theta)
  const normalForce = blockMass * gravity * Math.cos(rad);
  // Downhill component F_g = m * g * sin(theta)
  const gravityDownhill = blockMass * gravity * Math.sin(rad);
  // Max static friction F_s_max = mu_s * N
  const maxStaticFriction = muStatic * normalForce;
  // Kinetic friction F_k = mu_k * N
  const kineticFriction = muKinetic * normalForce;

  // Net pulling force along plane = gravityDownhill + appliedForce
  const totalDownhillDrive = gravityDownhill + appliedForce;
  const isSliding = totalDownhillDrive > maxStaticFriction;
  const actualFrictionForce = isSliding ? kineticFriction : totalDownhillDrive;
  const netAcceleratingForce = isSliding ? Math.max(0, totalDownhillDrive - kineticFriction) : 0;
  const acceleration = netAcceleratingForce / blockMass;

  // Chart data: Friction force vs Incline Angle sweep (0 to 60 deg)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let deg = 0; deg <= 60; deg += 3) {
      const r = (deg * Math.PI) / 180;
      const n = blockMass * gravity * Math.cos(r);
      const fg = blockMass * gravity * Math.sin(r);
      const fsMax = muStatic * n;
      const fk = muKinetic * n;
      const sliding = fg > fsMax;
      const frict = sliding ? fk : fg;
      points.push({
        t: deg, // X-axis: Incline Angle (deg)
        frictionForce: Number(frict.toFixed(2)),
        normalForce: Number(n.toFixed(2)),
      });
    }
    return points;
  }, [blockMass, gravity, muStatic, muKinetic]);

  return (
    <ExperimentWorkspace
      title="Static & Kinetic Friction on Inclined Plane"
      category="Class 8 / Applied Dynamics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setInclineAngleDeg(15);
        setBlockMass(2.0);
        setMuStatic(0.45);
        setMuKinetic(0.35);
        setAppliedForce(0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Measure static friction coefficients (μ_s) and kinetic friction coefficients (μ_k) for varied material interfaces. Determine the critical angle of repose (θ_c) where sliding begins.',
        governingEquations: [
          'Normal force: N = m · g · cos(θ)',
          'Maximum static friction: F_s_max = μ_s · N',
          'Kinetic friction: F_k = μ_k · N',
          'Angle of repose: tan(θ_critical) = μ_s',
          'Net downhill acceleration: a = g · (sin θ - μ_k · cos θ)',
        ],
        procedureSteps: [
          'Gradually increase incline angle θ until the block transitions from rest into motion.',
          'Note the critical angle of repose where downhill gravitational pull overcomes maximum static friction.',
          'Notice that kinetic friction during motion is always lower than peak static friction.',
          'Apply an external assisting pull force and observe the resulting net acceleration.',
        ],
        apparatusList: [
          'Variable-angle tiltable friction plane with protractor scale',
          'Interchangeable friction slider surfaces (Wood, Glass, Rubber, Metal)',
          'High-sensitivity force gauge dynamometer',
          'Precision digital angle finder sensor',
        ],
        realWorldApplication:
          'Automotive brake rotor friction pads, tire road traction in wet/icy conditions, conveyor belt slope limits in mining, and mountain road switchback gradients.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 0, 8]
                : cameraPreset === 'top'
                ? [0, 8, 0.1]
                : [4, 3, 6],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Friction3DViewport
            inclineAngleDeg={inclineAngleDeg}
            blockMass={blockMass}
            muStatic={muStatic}
            muKinetic={muKinetic}
            appliedForce={appliedForce}
            isSliding={isSliding}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Surface Contact Material Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              MATERIAL CONTACT INTERFACE
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                { name: 'Wood on Wood', s: 0.45, k: 0.35 },
                { name: 'Rubber on Concrete', s: 0.85, k: 0.65 },
                { name: 'Steel on Steel', s: 0.74, k: 0.57 },
                { name: 'Teflon on Steel', s: 0.04, k: 0.04 },
              ].map((mat) => (
                <button
                  key={mat.name}
                  onClick={() => {
                    setMuStatic(mat.s);
                    setMuKinetic(mat.k);
                  }}
                  className={`p-1.5 rounded border transition-colors ${
                    muStatic === mat.s
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {mat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Ramp Incline Angle (θ)</span>
                <span className="text-blue-600 font-bold">{inclineAngleDeg}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="55"
                step="1"
                value={inclineAngleDeg}
                onChange={(e) => setInclineAngleDeg(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 block mt-0.5">
                Angle of Repose: {((Math.atan(muStatic) * 180) / Math.PI).toFixed(1)}°
              </span>
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Block Mass (m)</span>
                <span className="text-blue-600 font-bold">{blockMass.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.5"
                value={blockMass}
                onChange={(e) => setBlockMass(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">External Pulling Force</span>
                <span className="text-amber-600 font-bold">{appliedForce} N</span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                step="1"
                value={appliedForce}
                onChange={(e) => setAppliedForce(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              TANGENTIAL FORCE TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">NORMAL FORCE (N)</span>
                <span className="text-blue-700 font-bold text-sm">{normalForce.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">FRICTION FORCE</span>
                <span className="text-purple-600 font-bold text-sm">{actualFrictionForce.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MAX STATIC LIMIT</span>
                <span className="text-amber-600 font-bold text-sm">{maxStaticFriction.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MOTION STATUS</span>
                <span
                  className={`font-bold text-sm ${
                    isSliding ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {isSliding ? `SLIDING (${acceleration.toFixed(2)} m/s²)` : 'STATIC LOCK'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="FRICTION FORCE vs INCLINE ANGLE"
            data={chartData}
            height={130}
            series={[{ key: 'frictionForce', label: 'Friction Force (N)', color: '#00f5d4' }]}
            xLabel="Incline Angle (°)"
          />
          <RealtimeTelemetryChart
            title="NORMAL FORCE ATTENUATION WITH TILT"
            data={chartData}
            height={130}
            series={[{ key: 'normalForce', label: 'Normal Force N (N)', color: '#38bdf8' }]}
            xLabel="Incline Angle (°)"
          />
        </div>
      }
    />
  );
}
