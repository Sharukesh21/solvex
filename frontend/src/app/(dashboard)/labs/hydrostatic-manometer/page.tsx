'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Manometer3DViewport } from '@/components/labs/Manometer3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Sliders, Plus, Gauge } from 'lucide-react';

export default function HydrostaticManometerLabPage() {
  const [fluidDensityKgM3, setFluidDensityKgM3] = useState<number>(1000.0); // Water = 1000
  const [probeDepthCm, setProbeDepthCm] = useState<number>(15.0); // Depth in liquid
  const [fluidName, setFluidName] = useState<string>('water');
  const [atmosphericPressureKPa] = useState<number>(101.325); // Standard P_atm in kPa
  const [gravityMps2] = useState<number>(9.81);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [observations, setObservations] = useState<Array<{
    id: number;
    fluid: string;
    depthCm: number;
    gaugeKPa: number;
    manometerDeltaHCm: number;
    absKPa: number;
  }>>([]);

  // Physical Hydrostatic Pressure Equations:
  // P_gauge = rho * g * h
  // P_abs = P_atm + P_gauge
  // U-tube manometer liquid height difference: delta_h = P_gauge / (rho_manometer * g)
  const depthMeters = probeDepthCm / 100.0;
  const gaugePressurePa = fluidDensityKgM3 * gravityMps2 * depthMeters;
  const gaugePressureKPa = gaugePressurePa / 1000.0;
  const absolutePressureKPa = atmosphericPressureKPa + gaugePressureKPa;
  const manometerDeltaHCm = (gaugePressurePa / (13600.0 * gravityMps2)) * 100.0;

  // Normalized immersion depth (0 to 1) for the 3D probe
  const submergedFraction = Math.min(1.0, probeDepthCm / 30.0);

  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let h = 0; h <= 50; h += 5) {
      const pGauge = (fluidDensityKgM3 * gravityMps2 * (h / 100.0)) / 1000.0;
      points.push({
        t: h,
        gaugeKPa: Number(pGauge.toFixed(2)),
        deltaHCm: Number(((pGauge * 1000.0) / (13600.0 * gravityMps2) * 100.0).toFixed(2)),
      });
    }
    return points;
  }, [fluidDensityKgM3, gravityMps2]);

  return (
    <ExperimentWorkspace
      title="Liquid Pressure & Hydrostatic Depth (P = ρ·g·h)"
      category="Class 8 / Fluid Pressure"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setFluidDensityKgM3(1000.0);
        setProbeDepthCm(15.0);
        setFluidName('water');
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Demonstrate that liquid pressure increases proportionally with depth (P = ρ·g·h) and depends on fluid density, independent of the vessel shape.',
        governingEquations: [
          'Hydrostatic gauge pressure: P_gauge = ρ · g · h',
          'Absolute pressure: P_abs = P_atm + ρ · g · h',
          'U-tube manometer differential: Δh = P_gauge / (ρ_m · g)',
        ],
        procedureSteps: [
          'Select the immersion fluid density (Kerosene 800 kg/m³, Water 1000 kg/m³, Brine 1150 kg/m³).',
          'Adjust probe depth h and observe the proportional rise in hydrostatic pressure.',
          'Verify that manometer liquid height difference Δh scales linearly with depth.',
        ],
        apparatusList: [
          'Cylindrical acrylic hydrostatic pressure vessel',
          'Flexible immersion rubber diaphragm probe',
          'Precision U-tube liquid column manometer',
        ],
        realWorldApplication:
          'Deep-sea submarine hull engineering, municipal water tower head pressure, and medical sphygmomanometer blood pressure gauges.',
      }}
      viewport3D={
        <Canvas shadows camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }} className="w-full h-full">
          <Manometer3DViewport
            fluidDensity={fluidDensityKgM3}
            probeDepthCm={probeDepthCm}
            gaugeKPa={gaugePressureKPa}
            manometerDeltaHCm={manometerDeltaHCm}
            isPlaying={isPlaying}
            timeScale={timeScale}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                PROBE IMMERSION DEPTH (h)
              </span>
              <span className="font-bold text-blue-700">{probeDepthCm.toFixed(1)} cm</span>
            </div>
            <input
              type="range"
              min="0"
              max="30"
              step="1"
              value={probeDepthCm}
              onChange={(e) => setProbeDepthCm(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              FLUID MEDIUM
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: 'Kerosene', rho: 800 },
                { name: 'Water', rho: 1000 },
                { name: 'Brine', rho: 1150 },
              ].map((f) => (
                <button
                  key={f.name}
                  onClick={() => {
                    setFluidDensityKgM3(f.rho);
                    setFluidName(f.name.toLowerCase());
                  }}
                  className={`py-1.5 px-2 rounded font-bold transition text-center ${
                    fluidDensityKgM3 === f.rho
                      ? 'bg-cyan-500 text-black shadow-md'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-700'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Gauge Pressure (P_g)</span>
              <span className="text-base font-bold text-blue-700">{gaugePressureKPa.toFixed(2)} kPa</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Manometer Δh (Hg)</span>
              <span className="text-base font-bold text-emerald-400">{manometerDeltaHCm.toFixed(2)} cm</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Absolute Pressure</span>
              <span className="text-base font-bold text-amber-600">{absolutePressureKPa.toFixed(2)} kPa</span>
            </div>
          </div>
        </div>
      }
    />
  );
}
