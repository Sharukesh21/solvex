'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { SpringSHM3DViewport } from '@/components/labs/SpringSHM3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { rk4Step } from '@/lib/physics/integrators';
import { Gauge, Sliders, Activity } from 'lucide-react';

export default function SpringSHMLabPage() {
  const [springConstantK, setSpringConstantK] = useState<number>(25); // N/m
  const [massKg, setMassKg] = useState<number>(1.0); // kg
  const [initialDisplacementM, setInitialDisplacementM] = useState<number>(0.6); // m
  const [dampingB, setDampingB] = useState<number>(0.05); // N·s/m

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [currentY, setCurrentY] = useState<number>(0.6);
  const [currentV, setCurrentV] = useState<number>(0);
  const [simTime, setSimTime] = useState<number>(0);
  const [telemetryHistory, setTelemetryHistory] = useState<DataPoint[]>([]);

  const stateRef = useRef({ y: 0.6, v: 0, t: 0 });

  const handleReset = useCallback(() => {
    stateRef.current = { y: initialDisplacementM, v: 0, t: 0 };
    setCurrentY(initialDisplacementM);
    setCurrentV(0);
    setSimTime(0);
    setTelemetryHistory([]);
  }, [initialDisplacementM]);

  useEffect(() => {
    const id = requestAnimationFrame(() => handleReset());
    return () => cancelAnimationFrame(id);
  }, [springConstantK, massKg, initialDisplacementM, dampingB, handleReset]);

  // RK4 SHM loop: d^2y/dt^2 = -(k/m)*y - (b/m)*v
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      const deltaSec = Math.min(0.05, (timestamp - lastTimestamp) / 1000) * timeScale;
      lastTimestamp = timestamp;

      const deriv = (_t: number, s: number[]): number[] => {
        const y = s[0];
        const v = s[1];
        const a = -(springConstantK / massKg) * y - (dampingB / massKg) * v;
        return [v, a];
      };

      const subSteps = 4;
      const subDt = deltaSec / subSteps;
      let { y, v, t } = stateRef.current;

      for (let s = 0; s < subSteps; s++) {
        const next = rk4Step(deriv, t, [y, v], subDt);
        y = next[0];
        v = next[1];
        t += subDt;
      }

      stateRef.current = { y, v, t };
      setCurrentY(y);
      setCurrentV(v);
      setSimTime(t);

      // Energy
      const ke = 0.5 * massKg * v * v;
      const pe = 0.5 * springConstantK * y * y;

      setTelemetryHistory((prev) => {
        const newPt: DataPoint = {
          t: Number(t.toFixed(2)),
          displacement: Number(y.toFixed(2)),
          velocity: Number(v.toFixed(2)),
          ke: Number(ke.toFixed(2)),
          pe: Number(pe.toFixed(2)),
        };
        const next = [...prev, newPt];
        return next.length > 120 ? next.slice(-120) : next;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, springConstantK, massKg, dampingB, timeScale]);

  const theoreticalPeriodSec = 2 * Math.PI * Math.sqrt(massKg / springConstantK);
  const naturalFrequencyHz = 1 / theoreticalPeriodSec;

  return (
    <ExperimentWorkspace
      title="Damped Harmonic Spring-Mass Oscillator"
      category="Class 11 / Oscillations & Elasticity"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={handleReset}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate Hooke’s Law and Simple Harmonic Motion (SHM) of a spring-mass oscillator. Solve the second-order differential equation using RK4 numerical integration, verify period dependence on mass and spring stiffness, and track kinetic/potential energy transformations.',
        governingEquations: [
          'Hooke’s Law restoring force: F_s = - k · y',
          'Equation of motion: m · d²y/dt² + b · dy/dt + k · y = 0',
          'Theoretical undamped period: T = 2π · √(m / k)',
          'Natural angular frequency: ω₀ = √(k / m)',
          'Total mechanical energy: E = ½ · k · y² + ½ · m · v²',
        ],
        procedureSteps: [
          'Set spring stiffness constant k from 10 N/m to 60 N/m and bob mass m from 0.5 kg to 3.0 kg.',
          'Displace the bob from equilibrium and start simulation to observe continuous harmonic oscillation.',
          'Notice how total energy exchanges periodically between elastic potential (pe) and kinetic (ke).',
          'Introduce viscous damping b to examine exponential envelope decay (underdamped harmonic motion).',
        ],
        apparatusList: [
          'Rigid steel gantry suspension frame with metric scale',
          'Calibrated helical extension springs (Phosphor bronze & High-carbon steel)',
          'Slotted cast-iron precision masses with hook carrier',
          'Laser photogate displacement transducer probe',
        ],
        realWorldApplication:
          'Automotive suspension shock absorbers, earthquake vibration dampers in suspension bridges, atomic force microscopy (AFM) cantilever tips, and gravimeter sensors.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 0, 6]
                : cameraPreset === 'top'
                ? [0, 6, 0.1]
                : [0, 0, 5],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <SpringSHM3DViewport
            displacementY={currentY}
            springLength={2.0}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Spring Constant (k)</span>
                <span className="text-blue-600 font-bold">{springConstantK} N/m</span>
              </div>
              <input
                type="range"
                min="10"
                max="80"
                step="5"
                value={springConstantK}
                onChange={(e) => setSpringConstantK(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Bob Mass (m)</span>
                <span className="text-blue-600 font-bold">{massKg.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                value={massKg}
                onChange={(e) => setMassKg(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Initial Displacement (y₀)</span>
                <span className="text-amber-600 font-bold">{initialDisplacementM.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.2"
                step="0.05"
                value={initialDisplacementM}
                onChange={(e) => setInitialDisplacementM(parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Viscous Damping (b)</span>
                <span className="text-purple-600 font-bold">{dampingB.toFixed(3)} N·s/m</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.2"
                step="0.01"
                value={dampingB}
                onChange={(e) => setDampingB(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              OSCILLATION TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">DISPLACEMENT (Y)</span>
                <span className="text-blue-700 font-bold text-sm">{currentY.toFixed(3)} m</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">VELOCITY (V)</span>
                <span className="text-purple-600 font-bold text-sm">{currentV.toFixed(2)} m/s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">THEORETICAL PERIOD</span>
                <span className="text-emerald-600 font-bold text-sm">{theoreticalPeriodSec.toFixed(3)} s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">NATURAL FREQ (f₀)</span>
                <span className="text-amber-600 font-bold text-sm">{naturalFrequencyHz.toFixed(2)} Hz</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="HARMONIC OSCILLATION y(t) & v(t)"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'displacement', label: 'Displacement (m)', color: '#00f5d4' },
              { key: 'velocity', label: 'Velocity (m/s)', color: '#a855f7' },
            ]}
          />
          <RealtimeTelemetryChart
            title="ENERGY CONSERVATION (KE vs PE)"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'pe', label: 'Elastic PE (J)', color: '#38bdf8' },
              { key: 'ke', label: 'Kinetic KE (J)', color: '#f59e0b' },
            ]}
          />
        </div>
      }
    />
  );
}
