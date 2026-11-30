'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Electricity3DViewport } from '@/components/labs/Electricity3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, Download, Zap, Compass, Activity, Award } from 'lucide-react';

interface BridgeRecord {
  knownR: number;
  balanceLengthL: number;
  remainderLength: number;
  wireLengthM: number;
  wireDiameterMm: number;
  calculatedX: number;
  calculatedResistivity: number;
}

export default function WheatstoneResistivityLabPage() {
  const [knownR, setKnownR] = useState<number>(5.0); // Known resistance R in ohms from resistance box
  const [wireLengthM, setWireLengthM] = useState<number>(1.0); // Length of specimen wire L in meters
  const [wireDiameterMm, setWireDiameterMm] = useState<number>(0.4); // Wire diameter d in mm (measured with screw gauge)
  const [trueUnknownX, setTrueUnknownX] = useState<number>(4.2); // True unknown coil resistance X in ohms
  const [jockeyPositionCm, setJockeyPositionCm] = useState<number>(50.0); // Jockey sliding contact position l on 100 cm wire

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');
  const [observations, setObservations] = useState<BridgeRecord[]>([]);

  // Physical Principles:
  // Null point condition for balanced Wheatstone bridge:
  // X / R = (100 - l) / l  =>  l_null = 100 * R / (X + R)
  const exactNullLengthCm = (100 * knownR) / (trueUnknownX + knownR);

  // Galvanometer deflection:
  // Potential difference between jockey contact point and central junction is proportional to (l - l_null)
  const galvanometerDeflectionDiv = (jockeyPositionCm - exactNullLengthCm) * 1.5;
  const isBalanced = Math.abs(jockeyPositionCm - exactNullLengthCm) < 0.2;

  // Calculated Unknown Resistance from current jockey position:
  // X_calc = R * (100 - l) / l
  const l = Math.max(0.1, Math.min(99.9, jockeyPositionCm));
  const calculatedX = knownR * ((100 - l) / l);

  // Specific Resistivity rho:
  // R_wire = rho * L / A  =>  rho = X * A / L = X * (pi * (d/2)^2) / L
  const radiusM = (wireDiameterMm / 2) * 1e-3;
  const crossAreaM2 = Math.PI * radiusM * radiusM;
  const calculatedResistivityOhmM = (calculatedX * crossAreaM2) / wireLengthM;

  // Telemetry Chart: Galvanometer deflection vs Jockey position l (cm)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let pos = 10; pos <= 90; pos += 5) {
      const defl = (pos - exactNullLengthCm) * 1.5;
      points.push({
        t: pos, // X-axis: Jockey position (cm)
        deflectionDiv: Number(defl.toFixed(1)),
        zeroLine: 0,
      });
    }
    return points;
  }, [exactNullLengthCm]);

  const recordObservation = () => {
    const rec: BridgeRecord = {
      knownR,
      balanceLengthL: Number(jockeyPositionCm.toFixed(1)),
      remainderLength: Number((100 - jockeyPositionCm).toFixed(1)),
      wireLengthM,
      wireDiameterMm,
      calculatedX: Number(calculatedX.toFixed(3)),
      calculatedResistivity: Number(calculatedResistivityOhmM.toExponential(4)),
    };
    setObservations([...observations, rec]);
  };

  return (
    <ExperimentWorkspace
      title="Wheatstone Bridge Metre Wire Resistivity"
      category="Class 12 / Current Electricity & Precision Metrology"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setKnownR(5.0);
        setWireLengthM(1.0);
        setWireDiameterMm(0.4);
        setJockeyPositionCm(50.0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Determine the resistance of a specimen wire using a metre Wheatstone bridge and deduce its specific electrical resistivity (ρ) using cross-sectional micrometer measurement.',
        governingEquations: [
          'Wheatstone Bridge Null Condition: P / Q = R / S',
          'Metre wire ratio: X / R = (100 - l) / l',
          'Unknown coil resistance: X = R · (100 - l) / l',
          'Specific electrical resistivity: ρ = (X · π · d²) / (4 · L)',
        ],
        procedureSteps: [
          'Introduce a suitable resistance R from the precision decade resistance box into the left gap.',
          'Connect the specimen resistance wire of length L in the right gap of the metre bridge.',
          'Gently glide the knife-edge brass jockey along the stretched manganin/constantan wire.',
          'Observe the deadbeat suspended-coil galvanometer until needle deflection settles exactly at zero (null point).',
          'Record the balancing length l and calculate X. Repeat with multiple known R values to eliminate contact errors.',
        ],
        apparatusList: [
          '1-metre manganin wire bridge on heavy hardwood base with thick copper terminal strips',
          'High-sensitivity deadbeat moving-coil ballistic galvanometer (30-0-30 scale)',
          'Precision decade resistance box (0.1 Ω to 100 Ω, Manganin non-inductive coils)',
          'High-precision micrometer screw gauge and steel metre rule',
        ],
        realWorldApplication:
          'Industrial strain gauge rosette sensor signal conditioning, RTD platinum temperature measurement bridges, Kelvin double bridge milliohm testing, and cable fault fault-localization.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }}
          gl={{ antialias: true, alpha: false }}
        >
          <color attach="background" args={['#050b14']} />
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[5, 8, 4]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-4, 3, -2]} intensity={0.4} color="#38bdf8" />
          <Electricity3DViewport
            voltage={2.0}
            rKnown={knownR}
            rUnknown={trueUnknownX}
            jockeyPosCm={jockeyPositionCm}
            current={2.0 / (knownR + trueUnknownX)}
            galvanoDeflectionDeg={galvanometerDeflectionDiv * 2}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-blue-600">
                <Sliders className="w-4 h-4" /> Bridge Controls
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Resistance Box (R)</span>
                <span className="font-mono text-white font-bold">{knownR.toFixed(1)} Ω</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={15.0}
                step={0.5}
                value={knownR}
                onChange={(e) => setKnownR(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Jockey Knife-Edge Position (l)</span>
                <span className="font-mono text-blue-700 font-bold">{jockeyPositionCm.toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min={5.0}
                max={95.0}
                step={0.1}
                value={jockeyPositionCm}
                onChange={(e) => setJockeyPositionCm(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                <span>Left Gap (0 cm)</span>
                <span className="text-emerald-400 font-mono">Null ~ {exactNullLengthCm.toFixed(1)} cm</span>
                <span>Right Gap (100 cm)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
              <div>
                <span className="text-[11px] text-slate-500 block mb-1">Wire Length (L)</span>
                <input
                  type="number"
                  step={0.1}
                  value={wireLengthM}
                  onChange={(e) => setWireLengthM(parseFloat(e.target.value) || 1.0)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-white"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block mb-1">Diameter (d mm)</span>
                <input
                  type="number"
                  step={0.02}
                  value={wireDiameterMm}
                  onChange={(e) => setWireDiameterMm(parseFloat(e.target.value) || 0.4)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border transition-all text-xs ${
              isBalanced
                ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-600'
                : 'border-cyan-500/20 bg-cyan-950/20 text-blue-700'
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5">
                <Activity className="w-4 h-4" /> Galvanometer Ballistics
              </span>
              <span className="font-mono text-sm">
                {galvanometerDeflectionDiv.toFixed(1)} div
              </span>
            </div>
            <p className="text-[11px] mt-1 text-slate-700">
              {isBalanced
                ? 'BRIDGE BALANCED: Galvanometer pointer resting at dead zero. Null condition satisfied.'
                : galvanometerDeflectionDiv > 0
                ? 'Deflecting right (+): Jockey is beyond the balancing point.'
                : 'Deflecting left (-): Jockey is before the balancing point.'}
            </p>
          </div>

          <button
            onClick={recordObservation}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-blue-700 border border-cyan-500/40 font-semibold text-xs transition-all shadow-lg shadow-cyan-950/40"
          >
            <Plus className="w-4 h-4" /> Record Balancing Length
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Unknown Resistance (X)
              </span>
              <span className="text-xl font-bold font-mono text-blue-700">
                {calculatedX.toFixed(3)}{' '}
                <span className="text-xs font-normal text-slate-500">Ω</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                True: {trueUnknownX.toFixed(2)} Ω
              </span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Specific Resistivity (ρ)
              </span>
              <span className="text-base font-bold font-mono text-emerald-600 truncate">
                {calculatedResistivityOhmM.toExponential(3)}{' '}
                <span className="text-xs font-normal text-slate-500">Ω·m</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Nichrome alloy range</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Balancing Length (l)
              </span>
              <span className="text-xl font-bold font-mono text-sky-300">
                {jockeyPositionCm.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">cm</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                (100 - l) = {(100 - jockeyPositionCm).toFixed(1)} cm
              </span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Wire Cross Area (A)
              </span>
              <span className="text-base font-bold font-mono text-amber-600 truncate">
                {crossAreaM2.toExponential(3)}{' '}
                <span className="text-xs font-normal text-slate-500">m²</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                d = {wireDiameterMm.toFixed(2)} mm
              </span>
            </div>
          </div>
        

          <div className="h-64 rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="text-xs font-medium text-slate-500 mb-2 block">
              Galvanometer Deflection (divisions) vs Jockey Position l (cm) [Null at zero-crossing]
            </span>
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'deflectionDiv', color: '#06b6d4', label: 'Deflection (div)' },
                { key: 'zeroLine', color: '#10b981', label: 'Null Center (0)' },
              ]}
              title="Galvanometer Deflection vs Jockey Position"
              xLabel="Position l (cm)"
            />
          </div>

          {observations.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Metre Bridge Observation Sheet ({observations.length})
                </span>
                <button
                  onClick={() => setObservations([])}
                  className="text-[10px] text-red-400 hover:text-red-300 underline"
                >
                  Clear Table
                </button>
              </div>
              <div className="overflow-x-auto max-h-48">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-white/5 text-slate-500 font-mono border-b border-white/10">
                    <tr>
                      <th className="p-1.5">R (Ω)</th>
                      <th className="p-1.5">l (cm)</th>
                      <th className="p-1.5">(100-l) (cm)</th>
                      <th className="p-1.5">X (Ω)</th>
                      <th className="p-1.5">Resistivity ρ (Ω·m)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {observations.map((obs, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="p-1.5">{obs.knownR}</td>
                        <td className="p-1.5 text-blue-700">{obs.balanceLengthL}</td>
                        <td className="p-1.5">{obs.remainderLength}</td>
                        <td className="p-1.5 text-emerald-600 font-bold">{obs.calculatedX}</td>
                        <td className="p-1.5 text-slate-700">{obs.calculatedResistivity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
