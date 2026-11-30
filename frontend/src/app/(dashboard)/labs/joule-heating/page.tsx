'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Electricity3DViewport } from '@/components/labs/Electricity3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Sliders, Plus, Flame } from 'lucide-react';

export default function JouleHeatingLabPage() {
  const [currentA, setCurrentA] = useState<number>(2.0); // Amperes
  const [coilResistanceOhm, setCoilResistanceOhm] = useState<number>(5.0); // Ohms
  const [heatingTimeSec, setHeatingTimeSec] = useState<number>(60); // Seconds
  const [waterMassKg, setWaterMassKg] = useState<number>(0.25); // 250 g water in calorimeter
  const [initialTempC] = useState<number>(25.0); // Ambient temp

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [observations, setObservations] = useState<Array<{
    id: number;
    current: number;
    resistance: number;
    time: number;
    powerW: number;
    heatJoules: number;
    finalTempC: number;
  }>>([]);

  // Physical Joule Heating Formulations:
  // Electrical Power: P = I^2 * R
  // Heat Energy Generated: H = I^2 * R * t
  // Temperature Rise: delta_T = H / (m_water * c_water + C_calorimeter)
  // Specific heat capacity of water: c_water = 4184 J/(kg * K)
  // Calorimeter water equivalent: C_cal = 40 J/K
  const cWater = 4184.0;
  const cCalorimeter = 40.0;
  const totalHeatCapacity = waterMassKg * cWater + cCalorimeter;

  const powerWatts = currentA * currentA * coilResistanceOhm;
  const heatEnergyJoules = powerWatts * heatingTimeSec;
  const deltaTempC = heatEnergyJoules / totalHeatCapacity;
  const finalTempC = initialTempC + deltaTempC;

  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let t = 0; t <= 300; t += 15) {
      const q = powerWatts * t;
      const tRise = q / totalHeatCapacity;
      points.push({
        t: t,
        tempC: Number((initialTempC + tRise).toFixed(1)),
        energyKJ: Number((q / 1000.0).toFixed(2)),
      });
    }
    return points;
  }, [powerWatts, totalHeatCapacity, initialTempC]);

  return (
    <ExperimentWorkspace
      title="Chemical & Heating Effects of Current (Joule's Law Calorimeter)"
      category="Class 8 / Thermal Physics & Circuit Power"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setCurrentA(2.0);
        setCoilResistanceOhm(5.0);
        setHeatingTimeSec(60);
        setObservations([]);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Verify Joule\u2019s Law of Electric Heating: H = I\u00b2\u00b7R\u00b7t. Measure the electrical heat energy dissipated by an immersed resistance coil, observe the resulting temperature rise of water in a calorimeter, and demonstrate that heat energy is directly proportional to current squared and resistance.',
        governingEquations: [
          'Joule\u2019s Heating Equation: H = I\u00b2\u00b7R\u00b7t = V\u00b7I\u00b7t',
          'Electric Power Dissipation: P = I\u00b2\u00b7R = V\u00b2/R',
          'Calorimetric Heat Absorption: H = (m_w\u00b7c_w + C_cal)\u00b7\u0394T',
          'Mechanical Equivalent of Heat: J = W / H \u2248 4.184 J/cal',
        ],
        procedureSteps: [
          'Fill the polished copper calorimeter with a measured mass of water (250 g).',
          'Record the initial water temperature with the precision digital thermometer.',
          'Close the circuit switch and maintain a steady current using the rheostat slider.',
          'Stir the water continuously with the ring stirrer to ensure uniform temperature.',
          'Record the final steady-state temperature and plot Temperature Rise versus Time.',
        ],
        apparatusList: [
          'Double-walled polished copper calorimeter vessel with felt insulation jacket',
          'Nichrome resistance wire heating coil (R = 5 \u03a9) with insulated terminal posts',
          'Precision digital thermistor probe (0.01 \u00b0C resolution) and DC ammeter',
        ],
        realWorldApplication:
          'Domestic water immersion heaters, electric kettle elements, automotive rear-window defrosters, and electrical fuse rating design.',
      }}
      viewport3D={
        <Canvas shadows camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }} className="w-full h-full">
          <Electricity3DViewport
            voltage={currentA * coilResistanceOhm}
            rKnown={coilResistanceOhm}
            rUnknown={coilResistanceOhm}
            jockeyPosCm={50}
            current={currentA}
            galvanoDeflectionDeg={Math.min(45, currentA * 8)}
            cameraPreset={cameraPreset}
            temperature={finalTempC}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Circuit Current */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2 shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                CIRCUIT CURRENT (I)
              </span>
              <span className="font-bold text-amber-600">{currentA.toFixed(1)} A</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.1"
              value={currentA}
              onChange={(e) => setCurrentA(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* Coil Resistance */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2 shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                HEATING COIL RESISTANCE (R)
              </span>
              <span className="font-bold text-blue-700">{coilResistanceOhm.toFixed(1)} \u03a9</span>
            </div>
            <input
              type="range"
              min="1.0"
              max="15.0"
              step="0.5"
              value={coilResistanceOhm}
              onChange={(e) => setCoilResistanceOhm(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* Heating Time */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2 shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                HEATING TIME (t)
              </span>
              <span className="font-bold text-rose-600">{heatingTimeSec} seconds</span>
            </div>
            <input
              type="range"
              min="10"
              max="300"
              step="10"
              value={heatingTimeSec}
              onChange={(e) => setHeatingTimeSec(parseInt(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <button
            onClick={() => {
              setObservations((prev) => [
                ...prev,
                {
                  id: prev.length + 1,
                  current: currentA,
                  resistance: coilResistanceOhm,
                  time: heatingTimeSec,
                  powerW: Number(powerWatts.toFixed(1)),
                  heatJoules: Number(heatEnergyJoules.toFixed(0)),
                  finalTempC: Number(finalTempC.toFixed(1)),
                },
              ]);
            }}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Record Thermal Run
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-500 block">Dissipated Power (P)</span>
              <span className="text-base font-bold text-blue-700">{powerWatts.toFixed(1)} W</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-500 block">Total Heat Generated</span>
              <span className="text-base font-bold text-emerald-600">{(heatEnergyJoules / 1000).toFixed(2)} kJ</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-500 block">Temperature Rise (\u0394T)</span>
              <span className="text-base font-bold text-amber-600">+{deltaTempC.toFixed(1)} \u00b0C</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[10px] text-slate-500 block">Final Water Temp</span>
              <span className="text-base font-bold text-rose-600">{finalTempC.toFixed(1)} \u00b0C</span>
            </div>
          </div>

          <div className="h-44 w-full bg-[rgba(248,250,252,0.9)] p-2 rounded-xl border border-slate-200 shadow-sm">
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'tempC', label: 'Water Temp (\u00b0C)', color: '#f43f5e' },
                { key: 'energyKJ', label: 'Heat Energy (kJ)', color: '#eab308' },
              ]}
              xLabel="Sample Range"
              title="Readings Telemetry"
            />
          </div>

          {observations.length > 0 && (
            <div className="p-2.5 bg-[rgba(248,250,252,0.9)] rounded-xl border border-slate-200 max-h-36 overflow-y-auto shadow-sm">
              <div className="grid grid-cols-4 text-slate-500 font-bold border-b border-slate-200 pb-1">
                <span>I (A)</span>
                <span>Power (W)</span>
                <span>Heat (kJ)</span>
                <span>T_final</span>
              </div>
              {observations.map((o) => (
                <div key={o.id} className="grid grid-cols-4 text-blue-700 py-0.5">
                  <span>{o.current}A</span>
                  <span>{o.powerW}W</span>
                  <span>{(o.heatJoules / 1000).toFixed(1)}kJ</span>
                  <span className="text-rose-600 font-bold">{o.finalTempC}\u00b0C</span>
                </div>
              ))}
            </div>
          )}
        </div>
      }
    />
  );
}
