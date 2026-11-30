'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Cyclotron3DViewport } from '@/components/labs/Cyclotron3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { PHYSICS_CONSTANTS } from '@/lib/physics';
import { Gauge, Sliders, Atom } from 'lucide-react';

export default function CyclotronLabPage() {
  const [magneticFieldB, setMagneticFieldB] = useState<number>(1.5); // Tesla
  const [deeRadiusM, setDeeRadiusM] = useState<number>(0.8); // meters
  const [rfVoltageKv, setRfVoltageKv] = useState<number>(50); // kV

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Proton properties
  const q = PHYSICS_CONSTANTS.e_charge;
  const m = PHYSICS_CONSTANTS.m_proton;

  // Cyclotron resonance frequency: f_c = q * B / (2 * pi * m)
  const cyclotronFreqHz = (q * magneticFieldB) / (2 * Math.PI * m);
  const cyclotronFreqMhz = cyclotronFreqHz / 1e6;

  // Maximum exit velocity: v_max = q * B * R / m
  const vMax = (q * magneticFieldB * deeRadiusM) / m;
  // Relativistic beta: v / c
  const beta = vMax / PHYSICS_CONSTANTS.c_light;
  // Kinetic energy: E = 1/2 * m * v_max^2 (in Joules and MeV)
  const energyJoules = 0.5 * m * vMax * vMax;
  const energyMev = energyJoules / (1.602e-13);

  // Number of Dee crossings required: N = E_total / (q * V_rf)
  const crossings = Math.round(energyJoules / (q * rfVoltageKv * 1000));

  // Chart data: Orbit radius r vs Kinetic Energy (r = sqrt(2mE) / (qB))
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let r = 0.1; r <= deeRadiusM; r += 0.05) {
      const v = (q * magneticFieldB * r) / m;
      const eMev = (0.5 * m * v * v) / 1.602e-13;
      points.push({
        t: Number((r * 100).toFixed(0)), // X-axis: Radius (cm)
        energy: Number(eMev.toFixed(2)),
        velocityFrac: Number((v / PHYSICS_CONSTANTS.c_light).toFixed(3)),
      });
    }
    return points;
  }, [magneticFieldB, deeRadiusM, q, m]);

  return (
    <ExperimentWorkspace
      title="Cyclotron Particle Accelerator & Lorentz Force"
      category="Class 12 / Modern Particle Physics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setMagneticFieldB(1.5);
        setDeeRadiusM(0.8);
        setRfVoltageKv(50);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Simulate charged particle acceleration in Lawrence’s Cyclotron under crossed electric and magnetic fields. Verify that cyclotron resonance frequency f_c is independent of orbit radius and particle speed in non-relativistic regimes.',
        governingEquations: [
          'Lorentz Force: F = q · (E + v × B)',
          'Magnetic centripetal equilibrium: q · v · B = m · v² / r  ⟹  r = m · v / (q · B)',
          'Cyclotron frequency: f_c = q · B / (2π · m)',
          'Maximum kinetic energy: E_max = q² · B² · R² / (2m)',
        ],
        procedureSteps: [
          'Set uniform magnetic field B from 0.5 T to 2.5 T and observe how resonance frequency f_c scales linearly with B.',
          'Adjust the high-frequency RF oscillating potential across the Dee gap.',
          'Track the outgoing proton spiral as it gains kinetic energy on each gap transit.',
          'Monitor relativistic velocity ratio β = v / c to verify validity of classical cyclotron limits.',
        ],
        apparatusList: [
          'Dual semi-circular hollow brass Dee vacuum cavities',
          'High-field neodymium-iron-boron electromagnet pole cores',
          'High-voltage radio-frequency (RF) sine generator (10 – 40 MHz)',
          'Hot-cathode hydrogen plasma proton injector source',
        ],
        realWorldApplication:
          'Medical radioisotope production for cancer PET scans (Fluorine-18), proton beam radiation therapy, and nuclear fission material transmutation research.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 10, 0.1]
                : cameraPreset === 'front'
                ? [0, 1, 9]
                : [5, 6, 8],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Cyclotron3DViewport
            magneticFieldB={magneticFieldB}
            frequencyRf={cyclotronFreqMhz}
            deeRadiusM={deeRadiusM}
            rfVoltageKv={rfVoltageKv}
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
                <span className="text-[11px]">Magnetic Field (B)</span>
                <span className="text-blue-600 font-bold">{magneticFieldB.toFixed(2)} T</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={magneticFieldB}
                onChange={(e) => setMagneticFieldB(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Dee Exit Radius (R)</span>
                <span className="text-purple-600 font-bold">{deeRadiusM.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="1.5"
                step="0.05"
                value={deeRadiusM}
                onChange={(e) => setDeeRadiusM(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Dee RF Voltage (V_rf)</span>
                <span className="text-amber-600 font-bold">{rfVoltageKv} kV</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={rfVoltageKv}
                onChange={(e) => setRfVoltageKv(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              ACCELERATOR TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">CYCLOTRON FREQ (f_c)</span>
                <span className="text-blue-700 font-bold text-sm">{cyclotronFreqMhz.toFixed(2)} MHz</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">EXIT KINETIC ENERGY</span>
                <span className="text-emerald-600 font-bold text-sm">{energyMev.toFixed(2)} MeV</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">RELATIVISTIC RATIO (v/c)</span>
                <span className="text-purple-600 font-bold text-sm">{(beta * 100).toFixed(1)}% c</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">GAP REVOLUTIONS</span>
                <span className="text-amber-600 font-bold text-sm">{crossings} cycles</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="EXIT KINETIC ENERGY vs DEE RADIUS E(r)"
            data={chartData}
            height={130}
            series={[{ key: 'energy', label: 'Proton Energy (MeV)', color: '#00f5d4' }]}
            xLabel="Orbit Radius r (cm)"
          />
          <RealtimeTelemetryChart
            title="VELOCITY PROPORTION (v/c) vs RADIUS"
            data={chartData}
            height={130}
            series={[{ key: 'velocityFrac', label: 'Beta (v/c)', color: '#a855f7' }]}
            xLabel="Orbit Radius r (cm)"
          />
        </div>
      }
    />
  );
}
