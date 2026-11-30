'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { CircularMotion3DViewport } from '@/components/labs/CircularMotion3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, RotateCw } from 'lucide-react';

export default function CircularMotionLabPage() {
  const [radiusM, setRadiusM] = useState<number>(1.2); // m
  const [angularVelRpm, setAngularVelRpm] = useState<number>(60); // RPM
  const [bobMassKg, setBobMassKg] = useState<number>(1.5); // kg

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Conversions
  const omegaRadS = (angularVelRpm * 2 * Math.PI) / 60;
  // Tangential velocity: v = r * omega
  const tangentialVelMs = radiusM * omegaRadS;
  // Centripetal acceleration: a_c = v^2 / r = r * omega^2
  const centripetalAccMs2 = radiusM * omegaRadS * omegaRadS;
  // Centripetal force: F_c = m * a_c
  const centripetalForceN = bobMassKg * centripetalAccMs2;
  // Period of revolution: T = 2 * pi / omega
  const periodSec = (2 * Math.PI) / Math.max(0.1, omegaRadS);

  // Chart data: Centripetal Force vs Angular Velocity (omega) sweep
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let rpm = 10; rpm <= 150; rpm += 10) {
      const om = (rpm * 2 * Math.PI) / 60;
      const fc = bobMassKg * radiusM * om * om;
      points.push({
        t: rpm, // X-axis: Rotation Speed (RPM)
        centripetalForce: Number(fc.toFixed(2)),
        linearSpeed: Number((radiusM * om).toFixed(2)),
      });
    }
    return points;
  }, [bobMassKg, radiusM]);

  return (
    <ExperimentWorkspace
      title="Centripetal Force & Uniform Circular Dynamics"
      category="Class 11 / Rotational Mechanics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setRadiusM(1.2);
        setAngularVelRpm(60);
        setBobMassKg(1.5);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate uniform circular motion (UCM) and quantify the inward radial centripetal force F_c required to maintain an orbit. Verify that centripetal acceleration scales quadratically with angular velocity (a_c = ω²·r).',
        governingEquations: [
          'Angular velocity relation: v = ω · r = 2π·r / T',
          'Centripetal acceleration: a_c = v² / r = ω² · r',
          'Centripetal force: F_c = m · a_c = m · ω² · r',
          'Optimal road banking angle: tan(θ) = v² / (r · g)',
        ],
        procedureSteps: [
          'Set rotational speed from 20 RPM to 120 RPM and observe quadratic growth of required tether tension.',
          'Vary the orbit radius r and inspect linear velocity scaling.',
          'Notice that inward centripetal acceleration is strictly perpendicular to instantaneous tangential velocity.',
          'Examine the F_c vs RPM curve to confirm the parabolic non-linear force response.',
        ],
        apparatusList: [
          'Precision variable-speed motor turntable assembly',
          'Digital optical rotary shaft encoder with tachometer',
          'Wireless strain-gauge radial tension sensor',
          'Interchangeable brass cylinder orbital masses',
        ],
        realWorldApplication:
          'Highway curved road banking design, centrifuge uranium isotope enrichment, rollercoaster loop structural g-force limits, and satellite orbital velocities.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 8, 0.1]
                : cameraPreset === 'front'
                ? [0, 2, 7]
                : [4, 5, 6],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <CircularMotion3DViewport
            radiusM={radiusM}
            angularVelRadS={omegaRadS}
            bobMassKg={bobMassKg}
            centripetalForceN={centripetalForceN}
            showVectors={showVectors}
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
                <span className="text-[11px]">Rotational Speed (ω)</span>
                <span className="text-blue-600 font-bold">{angularVelRpm} RPM</span>
              </div>
              <input
                type="range"
                min="10"
                max="150"
                step="5"
                value={angularVelRpm}
                onChange={(e) => setAngularVelRpm(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Orbital Radius (r)</span>
                <span className="text-purple-600 font-bold">{radiusM.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={radiusM}
                onChange={(e) => setRadiusM(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Bob Mass (m)</span>
                <span className="text-amber-600 font-bold">{bobMassKg.toFixed(1)} kg</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                value={bobMassKg}
                onChange={(e) => setBobMassKg(parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              CIRCULAR DYNAMICS TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">CENTRIPETAL FORCE (F_c)</span>
                <span className="text-blue-700 font-bold text-sm">{centripetalForceN.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">RADIAL ACCEL (a_c)</span>
                <span className="text-emerald-600 font-bold text-sm">{centripetalAccMs2.toFixed(2)} m/s²</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">LINEAR SPEED (v)</span>
                <span className="text-purple-600 font-bold text-sm">{tangentialVelMs.toFixed(2)} m/s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">PERIOD (T)</span>
                <span className="text-amber-600 font-bold text-sm">{periodSec.toFixed(2)} s</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="CENTRIPETAL FORCE vs ROTATIONAL RPM F_c(ω)"
            data={chartData}
            height={130}
            series={[{ key: 'centripetalForce', label: 'Centripetal Force (N)', color: '#00f5d4' }]}
            xLabel="Rotational Speed (RPM)"
          />
          <RealtimeTelemetryChart
            title="TANGENTIAL VELOCITY SCALING v(ω)"
            data={chartData}
            height={130}
            series={[{ key: 'linearSpeed', label: 'Tangential Speed (m/s)', color: '#a855f7' }]}
            xLabel="Rotational Speed (RPM)"
          />
        </div>
      }
    />
  );
}
