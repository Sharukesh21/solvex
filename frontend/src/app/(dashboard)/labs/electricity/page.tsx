'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Electricity3DViewport } from '@/components/labs/Electricity3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import {
  ohmsDerivedValues,
  wireResistance,
  metreBridgeBalance,
  WIRE_MATERIALS,
} from '@/lib/physics';
import { Zap, Gauge, Sliders, Activity, Plus } from 'lucide-react';

export default function ElectricityLabPage() {
  // Parameters
  const [voltage, setVoltage] = useState<number>(6.0); // Volts
  const [rKnown, setRKnown] = useState<number>(100.0); // Ohms
  const [jockeyPosCm, setJockeyPosCm] = useState<number>(45.0); // cm
  const [selectedMaterial, setSelectedMaterial] = useState<keyof typeof WIRE_MATERIALS>('nichrome');
  const [wireRadiusMm, setWireRadiusMm] = useState<number>(0.5); // mm
  const [wireLengthM, setWireLengthM] = useState<number>(1.0); // meters
  const [tempC, setTempC] = useState<number>(25.0); // Celsius
  const [internalR, setInternalR] = useState<number>(0.5); // Ohms

  // Playback & workspace controls
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Compute physical wire resistance
  const materialProps = WIRE_MATERIALS[selectedMaterial];
  const rWirePhysical = useMemo(() => {
    return wireResistance(
      materialProps.resistivity,
      wireLengthM,
      wireRadiusMm,
      tempC,
      materialProps.tempCoeff
    );
  }, [materialProps, wireLengthM, wireRadiusMm, tempC]);

  // Metre Bridge unknown resistance from jockey balance point
  // R_unknown = R_known * (100 - l1) / l1
  const rUnknownMeasured = useMemo(() => {
    const l1 = Math.max(1, Math.min(99, jockeyPosCm));
    return (rKnown * (100 - l1)) / l1;
  }, [rKnown, jockeyPosCm]);

  // Theoretical balance point on metre bridge for this wire:
  // l_bal = 100 * rKnown / (rKnown + rWirePhysical)
  const theoreticalBalanceCm = useMemo(() => {
    return (100 * rKnown) / (rKnown + rWirePhysical);
  }, [rKnown, rWirePhysical]);

  // Galvanometer needle deflection proportional to bridge imbalance (degrees, max ±45)
  const galvanoDeflectionDeg = useMemo(() => {
    const errorCm = jockeyPosCm - theoreticalBalanceCm;
    return Math.max(-45, Math.min(45, errorCm * 3.5));
  }, [jockeyPosCm, theoreticalBalanceCm]);

  // Ohm's law circuit telemetry
  const circuitMetrics = useMemo(() => {
    return ohmsDerivedValues(voltage, rKnown + rWirePhysical, internalR);
  }, [voltage, rKnown, rWirePhysical, internalR]);

  // Generate V-I curve chart data
  const viChartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    const totalR = rKnown + rWirePhysical + internalR;
    for (let v = 0; v <= 12; v += 1) {
      points.push({
        t: v, // X-axis: Voltage (V)
        current: Number((v / totalR).toFixed(4)),
        power: Number(((v * v) / totalR).toFixed(2)),
      });
    }
    return points;
  }, [rKnown, rWirePhysical, internalR]);

  return (
    <ExperimentWorkspace
      title="Metre Bridge & Ohm’s Law Resistance Console"
      category="Electricity & Magnetism Laboratory"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setVoltage(6.0);
        setRKnown(100.0);
        setJockeyPosCm(50.0);
        setTempC(25.0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Measure the unknown specific resistance (resistivity ρ) of a specimen alloy wire using the Wheatstone principle via a metre bridge null-deflection balance, and verify Ohm’s Law V = I·R.',
        governingEquations: [
          'Wheatstone balance condition: P / Q = R / S',
          'Metre bridge balance formula: R_unknown = R_known · (100 - l₁) / l₁',
          'Specific resistance (resistivity): ρ = (R · π · r²) / L',
          'Ohm’s law: I = V / (R_total + r_int)',
          'Joule heating power: P = I² · R',
          'Temperature dependence: R(T) = R₀ [1 + α · (T - T₀)]',
        ],
        procedureSteps: [
          'Select the alloy specimen material (Nichrome, Copper, Constantan) and adjust known resistance box R_known.',
          'Slide the knife-edge jockey along the 100 cm wire scale to find the galvanometer zero-center null deflection.',
          'Record the balancing length l₁ and calculate unknown resistance R_unknown using the bridge formula.',
          'Vary the DC power supply voltage from 1V to 12V and observe the linear V-I ohmic characteristic curve.',
        ],
        apparatusList: [
          '1-meter calibrated uniform alloy resistance wire bridge',
          'Moving-coil zero-center ballistic galvanometer',
          'Regulated low-ripple DC laboratory power supply',
          'Precision decimal resistance box (0.1Ω – 1000Ω)',
          'Brass knife-edge sliding jockey with vernier indicator',
        ],
        realWorldApplication:
          'Precision strain gauges in structural health monitoring, thermistor temperature transducers, Wheatstone bridge gas sensors, and high-voltage transmission fault locating.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 10, 0.1]
                : cameraPreset === 'front'
                ? [0, 2, 8]
                : [0, 4, 6],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Electricity3DViewport
            voltage={voltage}
            rKnown={rKnown}
            rUnknown={rUnknownMeasured}
            jockeyPosCm={jockeyPosCm}
            current={circuitMetrics.current}
            galvanoDeflectionDeg={galvanoDeflectionDeg}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Specimen Wire Material Dropdown */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              SPECIMEN ALLOY MATERIAL
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {(['nichrome', 'copper', 'constantan', 'aluminium'] as const).map((mat) => (
                <button
                  key={mat}
                  onClick={() => setSelectedMaterial(mat)}
                  className={`p-1.5 rounded border uppercase transition-colors ${
                    selectedMaterial === mat
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {mat}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">DC Supply Voltage (V)</span>
                <span className="text-blue-600 font-bold">{voltage.toFixed(1)} V</span>
              </div>
              <input
                type="range"
                min="1"
                max="15"
                step="0.5"
                value={voltage}
                onChange={(e) => setVoltage(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Known Resistance (R_K)</span>
                <span className="text-blue-600 font-bold">{rKnown} Ω</span>
              </div>
              <input
                type="range"
                min="10"
                max="500"
                step="10"
                value={rKnown}
                onChange={(e) => setRKnown(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Jockey Position (l₁)</span>
                <span className="text-amber-600 font-bold">{jockeyPosCm.toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min="5"
                max="95"
                step="0.5"
                value={jockeyPosCm}
                onChange={(e) => setJockeyPosCm(parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 block mt-0.5">
                Target Null Balance: {theoreticalBalanceCm.toFixed(1)} cm
              </span>
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Wire Temperature</span>
                <span className="text-rose-400 font-bold">{tempC.toFixed(0)} °C</span>
              </div>
              <input
                type="range"
                min="20"
                max="150"
                step="5"
                value={tempC}
                onChange={(e) => setTempC(parseInt(e.target.value))}
                className="w-full accent-rose-400 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Sensor Readouts */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              DIGITAL MULTIMETER READOUTS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">LOOP CURRENT (I)</span>
                <span className="text-blue-700 font-bold text-sm">
                  {(circuitMetrics.current * 1000).toFixed(1)} mA
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MEASURED R_X</span>
                <span className="text-blue-700 font-bold text-sm">
                  {rUnknownMeasured.toFixed(2)} Ω
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">GALVANOMETER</span>
                <span
                  className={`font-bold text-sm ${
                    Math.abs(galvanoDeflectionDeg) < 1.0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {Math.abs(galvanoDeflectionDeg) < 1.0
                    ? 'NULL BALANCED'
                    : `${galvanoDeflectionDeg > 0 ? '+' : ''}${galvanoDeflectionDeg.toFixed(1)}°`}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">JOULE POWER (P)</span>
                <span className="text-amber-600 font-bold text-sm">
                  {(circuitMetrics.power * 1000).toFixed(1)} mW
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="OHMIC V-I CHARACTERISTIC CURVE"
            data={viChartData}
            height={130}
            series={[{ key: 'current', label: 'Current I (A)', color: '#00f5d4' }]}
            xLabel="Voltage V (V)"
          />
          <RealtimeTelemetryChart
            title="JOULE POWER DISSIPATION vs VOLTAGE"
            data={viChartData}
            height={130}
            series={[{ key: 'power', label: 'Power P (W)', color: '#f59e0b' }]}
            xLabel="Voltage V (V)"
          />
        </div>
      }
    />
  );
}
