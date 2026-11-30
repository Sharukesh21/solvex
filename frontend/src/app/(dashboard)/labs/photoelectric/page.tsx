'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Photoelectric3DViewport } from '@/components/labs/Photoelectric3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { PHYSICS_CONSTANTS } from '@/lib/physics';
import { Gauge, Sliders, Sun } from 'lucide-react';

export default function PhotoelectricLabPage() {
  const [wavelengthNm, setWavelengthNm] = useState<number>(380); // nm
  const [targetMaterial, setTargetMaterial] = useState<'cesium' | 'potassium' | 'zinc' | 'platinum'>('cesium');
  const [intensityMw, setIntensityMw] = useState<number>(50); // mW/cm^2
  const [retardingVoltageV, setRetardingVoltageV] = useState<number>(0); // Volts

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Work function values in eV
  const workFunctionsEv = {
    cesium: 2.14,
    potassium: 2.30,
    zinc: 4.31,
    platinum: 6.35,
  };

  const workFunctionEv = workFunctionsEv[targetMaterial];
  // Photon energy: E = h*c / lambda (in eV)
  // hc = 1240 eV·nm
  const photonEnergyEv = 1240 / Math.max(100, wavelengthNm);
  // Max kinetic energy of photoelectrons: K_max = E_photon - Phi
  const kMaxEv = Math.max(0, photonEnergyEv - workFunctionEv);
  const stoppingPotentialV = kMaxEv; // in Volts

  const hasEmission = photonEnergyEv > workFunctionEv;

  // Photocurrent with retarding voltage: saturation current I_sat proportional to intensity
  const saturationCurrentUa = hasEmission ? intensityMw * 1.5 : 0;
  // If retarding voltage opposes flow:
  const currentUa =
    retardingVoltageV >= stoppingPotentialV
      ? 0
      : saturationCurrentUa * (1 - Math.max(0, retardingVoltageV) / (stoppingPotentialV || 1));

  // Chart data: Stopping potential vs Frequency (Einstein Photoelectric Plot)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    // Sweep frequency from 3e14 to 12e14 Hz
    for (let f14 = 3; f14 <= 12; f14 += 0.5) {
      const fHz = f14 * 1e14;
      const hEv = 4.1357e-15; // eV·s
      const ePhot = hEv * fHz;
      const vStop = Math.max(0, ePhot - workFunctionEv);
      points.push({
        t: f14, // X-axis: Frequency (x10^14 Hz)
        stoppingPotential: Number(vStop.toFixed(2)),
      });
    }
    return points;
  }, [workFunctionEv]);

  return (
    <ExperimentWorkspace
      title="Einstein’s Photoelectric Effect & Work Function"
      category="Class 12 / Quantum Physics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setWavelengthNm(380);
        setTargetMaterial('cesium');
        setRetardingVoltageV(0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Demonstrate Einstein’s quantum photoelectric equation: K_max = h·f - Φ. Verify threshold frequency (f₀), stopping potential (V₀), and prove that photocurrent scales with light intensity while stopping voltage depends strictly on incident photon frequency.',
        governingEquations: [
          'Einstein’s photoelectric equation: K_max = h · f - Φ',
          'Photon energy: E = h · c / λ = (1240 eV·nm) / λ',
          'Stopping potential: e · V₀ = K_max = h · (f - f₀)',
          'Threshold frequency: f₀ = Φ / h',
        ],
        procedureSteps: [
          'Select metal cathode target (Cesium Φ = 2.14 eV, Potassium Φ = 2.30 eV, or Zinc Φ = 4.31 eV).',
          'Vary incident wavelength λ across infrared, visible spectrum, and ultraviolet.',
          'Notice that red light (λ > 650 nm) produces zero emission regardless of intensity if photon energy < Φ.',
          'Apply an opposing retarding voltage to determine the exact cut-off stopping potential V₀.',
        ],
        apparatusList: [
          'Evacuated quartz envelope vacuum phototube with guard rings',
          'Monochromatic wavelength selector filter grating wheel',
          'Micro-ammeter picoammeter photocurrent readout',
          'Precision variable DC bias reverse potential source',
        ],
        realWorldApplication:
          'Digital camera CMOS/CCD image sensors, night-vision photomultiplier tubes (PMT), solar photovoltaic panels, and street light dusk-to-dawn optical sensors.',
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
                : [0, 2, 5],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Photoelectric3DViewport
            wavelengthNm={wavelengthNm}
            stoppingVoltageV={stoppingPotentialV}
            currentUa={currentUa}
            hasEmission={hasEmission}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Target Cathode Metal Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              PHOTOCATHODE TARGET METAL (Φ)
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                { name: 'Cesium (2.14 eV)', key: 'cesium' as const },
                { name: 'Potassium (2.30 eV)', key: 'potassium' as const },
                { name: 'Zinc (4.31 eV)', key: 'zinc' as const },
                { name: 'Platinum (6.35 eV)', key: 'platinum' as const },
              ].map((m) => (
                <button
                  key={m.key}
                  onClick={() => setTargetMaterial(m.key)}
                  className={`p-1.5 rounded border transition-colors ${
                    targetMaterial === m.key
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Incident Wavelength (λ)</span>
                <span className="text-blue-600 font-bold">{wavelengthNm} nm</span>
              </div>
              <input
                type="range"
                min="200"
                max="750"
                step="10"
                value={wavelengthNm}
                onChange={(e) => setWavelengthNm(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Retarding Voltage (V_rev)</span>
                <span className="text-purple-600 font-bold">{retardingVoltageV.toFixed(2)} V</span>
              </div>
              <input
                type="range"
                min="0"
                max="3.0"
                step="0.05"
                value={retardingVoltageV}
                onChange={(e) => setRetardingVoltageV(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Light Source Intensity</span>
                <span className="text-amber-600 font-bold">{intensityMw} mW/cm²</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="10"
                value={intensityMw}
                onChange={(e) => setIntensityMw(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              PHOTOELECTRIC QUANTUM SENSORS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">PHOTON ENERGY (h·f)</span>
                <span className="text-blue-700 font-bold text-sm">{photonEnergyEv.toFixed(2)} eV</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">STOPPING POTENTIAL</span>
                <span className="text-emerald-600 font-bold text-sm">{stoppingPotentialV.toFixed(2)} V</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">PHOTOCURRENT (I)</span>
                <span className="text-purple-600 font-bold text-sm">{currentUa.toFixed(1)} μA</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">EMISSION STATE</span>
                <span
                  className={`font-bold text-sm ${
                    hasEmission ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {hasEmission ? 'ACTIVE EMISSION' : 'BELOW THRESHOLD'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="w-full h-full">
          <RealtimeTelemetryChart
            title="EINSTEIN STOPPING POTENTIAL vs LIGHT FREQUENCY V₀(f)"
            data={chartData}
            height={130}
            series={[{ key: 'stoppingPotential', label: 'Stopping Voltage V₀ (V)', color: '#00f5d4' }]}
            xLabel="Frequency (x10^14 Hz)"
          />
        </div>
      }
    />
  );
}
