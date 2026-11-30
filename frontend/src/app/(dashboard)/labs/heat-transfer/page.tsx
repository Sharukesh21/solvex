'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { HeatTransfer3DViewport } from '@/components/labs/HeatTransfer3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Flame } from 'lucide-react';

export default function HeatTransferLabPage() {
  const [heaterTemp, setHeaterTemp] = useState<number>(100); // °C
  const [rodMaterial, setRodMaterial] = useState<'copper' | 'aluminum' | 'iron' | 'glass'>('copper');
  const ambientTemp = 20; // °C
  const rodLengthM = 0.5; // m

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Thermal conductivities k (W/(m·K))
  const conductivities = {
    copper: 385,
    aluminum: 205,
    iron: 80,
    glass: 0.8,
  };

  const kThermal = conductivities[rodMaterial];
  // Steady state end temperature: T_end = T_amb + (T_heat - T_amb) * exp(-L / l_decay)
  const lDecayM = 0.1 + (kThermal / 400) * 0.4;
  const tempEndC = ambientTemp + (heaterTemp - ambientTemp) * Math.exp(-rodLengthM / lDecayM);
  // Heat current H = k * A * dT/dx
  const areaM2 = Math.PI * (0.01 ** 2);
  const heatCurrentWatts = (kThermal * areaM2 * (heaterTemp - tempEndC)) / rodLengthM;

  // Chart data: Temperature distribution along rod length T(x)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let xCm = 0; xCm <= 50; xCm += 5) {
      const xM = xCm / 100;
      const tAtX = ambientTemp + (heaterTemp - ambientTemp) * Math.exp(-xM / lDecayM);
      points.push({
        t: xCm, // X-axis: Distance along rod (cm)
        temperature: Number(tAtX.toFixed(1)),
      });
    }
    return points;
  }, [heaterTemp, lDecayM]);

  return (
    <ExperimentWorkspace
      title="Thermal Conduction & Fourier Heat Flow"
      category="Class 7 / Thermodynamics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setHeaterTemp(100);
        setRodMaterial('copper');
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate 1D steady-state thermal conduction governed by Fourier’s Law. Quantify thermal conductivities (k) across varied materials (Copper, Aluminum, Iron, Glass) and measure thermal gradient decay along a cylindrical specimen.',
        governingEquations: [
          'Fourier’s Law of Conduction: H = dQ/dt = - k · A · (dT / dx)',
          'Thermal resistance: R_th = L / (k · A)',
          'Temperature profile: T(x) = T_ambient + (T_hot - T_ambient) · e^(-x / λ)',
          'Heat transfer rate: Q = m · c · ΔT',
        ],
        procedureSteps: [
          'Set electric heater temperature from 50°C to 150°C to drive thermal flow.',
          'Compare the thermal penetration depth between Copper (k = 385 W/m·K) and Glass (k = 0.8 W/m·K).',
          'Notice how temperature decreases exponentially along the rod away from the heat source.',
          'Record steady-state temperature gradients and calculate the total heat transfer power in Watts.',
        ],
        apparatusList: [
          'Ingenhousz thermal conductivity bar comparator',
          'Thermocouple temperature sensor probe array',
          'Regulated heating block with digital PID thermostat',
          'Thermal insulator insulation sleeve casing',
        ],
        realWorldApplication:
          'Computer CPU heat pipe cooling sinks, building thermal wall insulation ratings (R-value), spacecraft atmospheric re-entry heat shields, and cryogenic storage vessel double-wall design.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 0, 7]
                : cameraPreset === 'top'
                ? [0, 7, 0.1]
                : [0, 2, 6],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <HeatTransfer3DViewport
            heaterTemp={heaterTemp}
            rodMaterial={rodMaterial}
            thermalConductivity={kThermal}
            simTime={1.0}
            isPlaying={isPlaying}
            timeScale={timeScale}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Rod Specimen Material */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              SPECIMEN CONDUCTOR MATERIAL
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {(['copper', 'aluminum', 'iron', 'glass'] as const).map((mat) => (
                <button
                  key={mat}
                  onClick={() => setRodMaterial(mat)}
                  className={`p-1.5 rounded border uppercase transition-colors ${
                    rodMaterial === mat
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {mat} ({conductivities[mat]} W/mK)
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Heater Block Temp (T_hot)</span>
                <span className="text-orange-400 font-bold">{heaterTemp}°C</span>
              </div>
              <input
                type="range"
                min="40"
                max="180"
                step="5"
                value={heaterTemp}
                onChange={(e) => setHeaterTemp(parseInt(e.target.value))}
                className="w-full accent-orange-400 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              THERMAL CONDUCTIVITY READOUTS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">HOT END TEMP</span>
                <span className="text-orange-400 font-bold text-sm">{heaterTemp}°C</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">COLD END TEMP</span>
                <span className="text-blue-700 font-bold text-sm">{tempEndC.toFixed(1)}°C</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">CONDUCTIVITY (k)</span>
                <span className="text-purple-600 font-bold text-sm">{kThermal} W/(m·K)</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">HEAT FLOW RATE</span>
                <span className="text-emerald-600 font-bold text-sm">{heatCurrentWatts.toFixed(2)} W</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="w-full h-full">
          <RealtimeTelemetryChart
            title="STEADY-STATE TEMPERATURE GRADIENT ALONG ROD T(x)"
            data={chartData}
            height={130}
            series={[{ key: 'temperature', label: 'Temperature (°C)', color: '#f97316' }]}
            xLabel="Position Along Rod (cm)"
          />
        </div>
      }
    />
  );
}
