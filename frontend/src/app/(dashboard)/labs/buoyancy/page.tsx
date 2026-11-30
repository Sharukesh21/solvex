'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Buoyancy3DViewport } from '@/components/labs/Buoyancy3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, Download, Droplet } from 'lucide-react';

export default function BuoyancyLabPage() {
  // Parameters
  const [fluidDensity, setFluidDensity] = useState<number>(1000); // kg/m^3 (Water)
  const [objectDensity, setObjectDensity] = useState<number>(700); // kg/m^3 (Wood)
  const [objectVolumeCm3, setObjectVolumeCm3] = useState<number>(500); // cm^3
  const [gravity, setGravity] = useState<number>(9.81);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Physical calculations
  // V in m^3
  const volumeM3 = objectVolumeCm3 * 1e-6;
  // Object Mass (kg): m = rho_obj * V
  const objectMassKg = objectDensity * volumeM3;
  // Weight in air (N): W = m * g
  const weightAirN = objectMassKg * gravity;

  // Submerged Fraction: V_sub / V = rho_obj / rho_fluid
  const submergedFraction = Math.min(1.0, objectDensity / fluidDensity);
  // Volume displaced: V_disp = submergedFraction * V
  const volumeDisplacedM3 = submergedFraction * volumeM3;
  // Buoyant force (Archimedes): F_b = rho_fluid * V_disp * g
  const buoyantForceN = fluidDensity * volumeDisplacedM3 * gravity;
  // Apparent weight in fluid: W_app = W - F_b
  const apparentWeightN = Math.max(0, weightAirN - buoyantForceN);
  // Float status
  const isFloating = objectDensity < fluidDensity;
  const isNeutral = Math.abs(objectDensity - fluidDensity) < 1e-3;

  // Chart data: Buoyant force vs Submerged Depth/Fraction
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let f = 0; f <= 1.0; f += 0.1) {
      const vDisp = f * volumeM3;
      const fb = fluidDensity * vDisp * gravity;
      points.push({
        t: Number((f * 100).toFixed(0)), // X-axis: % submerged
        buoyantForce: Number(fb.toFixed(2)),
        apparentWeight: Number(Math.max(0, weightAirN - fb).toFixed(2)),
      });
    }
    return points;
  }, [fluidDensity, volumeM3, gravity, weightAirN]);

  return (
    <ExperimentWorkspace
      title="Archimedes’ Principle & Density Buoyancy"
      category="Class 6 / Foundational Hydrostatics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setFluidDensity(1000);
        setObjectDensity(700);
        setObjectVolumeCm3(500);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Demonstrate Archimedes’ Principle: any body completely or partially submerged in a fluid at rest is acted upon by an upward buoyant force equal to the weight of fluid displaced.',
        governingEquations: [
          'Buoyant force: F_b = ρ_fluid · V_displaced · g',
          'Law of floatation: Fraction submerged = ρ_object / ρ_fluid',
          'Apparent weight: W_apparent = W_air - F_b',
          'Object mass: m = ρ_object · V_total',
        ],
        procedureSteps: [
          'Select fluid medium (Fresh Water 1000 kg/m³, Brine 1150 kg/m³, or Cooking Oil 850 kg/m³).',
          'Adjust object density from Cork (250 kg/m³) to Aluminum (2700 kg/m³).',
          'Observe the equilibrium submersion depth where upward buoyant force matches gravity.',
          'Notice that when object density exceeds fluid density, it sinks with zero buoyant equilibrium.',
        ],
        apparatusList: [
          'Graduated borosilicate overflow displacement can',
          'Precision digital balance and spring dynamometer',
          'Standard density specimen cylinders (Wood, Plastic, Iron)',
          'Hydrometer for specific gravity testing',
        ],
        realWorldApplication:
          'Submarine ballast tank control, steel cargo ship hull displacement calculations, hot-air balloon atmospheric lift, and hydrometer alcohol proof tests.',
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
                : [3, 2, 5],
            fov: 48,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Buoyancy3DViewport
            fluidDensity={fluidDensity}
            objectDensity={objectDensity}
            objectVolume={volumeM3}
            submergedFraction={submergedFraction}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Fluid Density Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              LIQUID MEDIUM DENSITY (ρ_f)
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: 'Pure Water', rho: 1000 },
                { name: 'Sea Brine', rho: 1030 },
                { name: 'Veg Oil', rho: 920 },
                { name: 'Glycerin', rho: 1260 },
                { name: 'Mercury', rho: 13600 },
                { name: 'Ethanol', rho: 789 },
              ].map((f) => (
                <button
                  key={f.name}
                  onClick={() => setFluidDensity(f.rho)}
                  className={`p-1.5 rounded border transition-colors ${
                    fluidDensity === f.rho
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Object Density (ρ_obj)</span>
                <span className="text-blue-600 font-bold">{objectDensity} kg/m³</span>
              </div>
              <input
                type="range"
                min="100"
                max="2500"
                step="50"
                value={objectDensity}
                onChange={(e) => setObjectDensity(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Object Volume</span>
                <span className="text-blue-600 font-bold">{objectVolumeCm3} cm³</span>
              </div>
              <input
                type="range"
                min="100"
                max="1000"
                step="50"
                value={objectVolumeCm3}
                onChange={(e) => setObjectVolumeCm3(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              HYDROSTATIC FORCE TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">UPWARD BUOYANT F_b</span>
                <span className="text-blue-700 font-bold text-sm">{buoyantForceN.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">WEIGHT IN AIR</span>
                <span className="text-purple-600 font-bold text-sm">{weightAirN.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">APPARENT WEIGHT</span>
                <span className="text-amber-600 font-bold text-sm">{apparentWeightN.toFixed(2)} N</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">FLOAT STATE</span>
                <span
                  className={`font-bold text-sm ${
                    isFloating ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isFloating ? `${(submergedFraction * 100).toFixed(0)}% SUBMERGED` : 'SUNKEN'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="BUOYANT FORCE vs SUBMERGED FRACTION"
            data={chartData}
            height={130}
            series={[{ key: 'buoyantForce', label: 'Buoyant Force (N)', color: '#00f5d4' }]}
            xLabel="% Submerged"
          />
          <RealtimeTelemetryChart
            title="APPARENT WEIGHT LOSS IN FLUID"
            data={chartData}
            height={130}
            series={[{ key: 'apparentWeight', label: 'Apparent Weight (N)', color: '#f59e0b' }]}
            xLabel="% Submerged"
          />
        </div>
      }
    />
  );
}
