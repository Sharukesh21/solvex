'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { MagneticField3DViewport } from '@/components/labs/MagneticField3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Sliders, Plus, Compass } from 'lucide-react';

export default function OerstedCompassLabPage() {
  const [wireCurrentA, setWireCurrentA] = useState<number>(3.0);
  const [radialDistanceCm, setRadialDistanceCm] = useState<number>(2.5); // cm from wire
  const [isCurrentReversed, setIsCurrentReversed] = useState<boolean>(true);
  const [earthFieldMicroT, setEarthFieldMicroT] = useState<number>(35.0); // Earth's horizontal component ~35 μT
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [observations, setObservations] = useState<Array<{
    id: number;
    current: number;
    distanceCm: number;
    wireFieldMicroT: number;
    deflectionAngleDeg: number;
  }>>([]);

  // Physical Biot-Savart field for a long straight wire:
  // B_wire = (mu_0 * I) / (2 * pi * r)
  // mu_0 = 4*pi * 10^-7 T*m/A => B = (2 * 10^-7 * I) / r
  const effectiveCurrent = isCurrentReversed ? -wireCurrentA : wireCurrentA;
  const radiusMeters = Math.max(0.005, radialDistanceCm / 100.0);
  const wireFieldTesla = (2e-7 * Math.abs(effectiveCurrent)) / radiusMeters;
  const wireFieldMicroT = wireFieldTesla * 1e6;

  // Tangent Law of magnetic deflection:
  // tan(theta) = B_wire / B_earth  =>  theta = atan(B_wire / B_earth)
  const sign = effectiveCurrent >= 0 ? 1 : -1;
  const deflectionAngleRad = Math.atan(wireFieldMicroT / earthFieldMicroT) * sign;
  const deflectionAngleDeg = (deflectionAngleRad * 180.0) / Math.PI;

  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let i = 0.5; i <= 10.0; i += 0.5) {
      const bField = (2e-7 * i) / (radialDistanceCm / 100.0) * 1e6;
      const angle = (Math.atan(bField / earthFieldMicroT) * 180.0) / Math.PI;
      points.push({
        t: i,
        current: i,
        field: Number(bField.toFixed(1)),
        deflection: Number(angle.toFixed(1)),
      });
    }
    return points;
  }, [radialDistanceCm, earthFieldMicroT]);

  return (
    <ExperimentWorkspace
      title="Electric Current Magnetic Effects (Oersted Apparatus)"
      category="Class 7 / Electromagnetism & Magnetic Fields"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setWireCurrentA(3.0);
        setRadialDistanceCm(2.5);
        setIsCurrentReversed(false);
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
          'Demonstrate Hans Christian Oersted’s discovery that an electric current produces a surrounding magnetic field. Use a precision tangent compass to verify the Right-Hand Thumb Rule, demonstrate field reversal, and validate the inverse-distance dependence of magnetic flux density.',
        governingEquations: [
          'Biot–Savart Straight Conductor: B = (μ₀·I) / (2π·r)',
          'Tangent Law of Deflection: tan(θ) = B_wire / B_earth',
          'Earth Horizontal Field Balance: B_wire = B_h·tan(θ)',
          'Right-Hand Grip Rule: Direction of curl represents magnetic field vectors',
        ],
        procedureSteps: [
          'Align the straight copper conductor parallel to the magnetic needle in the magnetic meridian.',
          'Close the circuit and adjust the current from 1.0 A to 8.0 A using the rheostat slider.',
          'Observe the magnetic compass deflection and confirm that tan(θ) is directly proportional to current.',
          'Reverse the current direction: note that the needle deflects in the diametrically opposite direction.',
          'Vary the distance between the wire and the compass to prove inverse proportionality (B ∝ 1/r).',
        ],
        apparatusList: [
          'Non-magnetic wooden bench with vertical and horizontal copper test conductors',
          'Liquid-damped magnetic compass needle with jewel bearing on brass pivot',
          'Variable DC laboratory power supply (0–10 A) with commutator reversing switch',
        ],
        realWorldApplication:
          'Galvanometers, electromagnetic relays, hall-effect current clamps, and electric motor stators.',
      }}
      viewport3D={
        <Canvas shadows camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }} className="w-full h-full">
          <MagneticField3DViewport
            currentAmps={effectiveCurrent}
            solenoidTurns={1}
            coreRelativeMu={1.0}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                WIRE CURRENT (I)
              </span>
              <span className="font-bold text-amber-600">{wireCurrentA.toFixed(1)} A</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="10.0"
              step="0.2"
              value={wireCurrentA}
              onChange={(e) => setWireCurrentA(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                RADIAL DISTANCE (r)
              </span>
              <span className="font-bold text-blue-700">{radialDistanceCm.toFixed(1)} cm</span>
            </div>
            <input
              type="range"
              min="1.0"
              max="8.0"
              step="0.2"
              value={radialDistanceCm}
              onChange={(e) => setRadialDistanceCm(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-[rgba(248,250,252,0.9)] rounded-lg border border-blue-200">
            <span className="text-[10px] text-slate-700 font-bold uppercase">REVERSE POLARITY</span>
            <button
              onClick={() => setIsCurrentReversed(!isCurrentReversed)}
              className={`px-3 py-1 rounded text-[10px] font-bold border transition ${
                isCurrentReversed
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                  : 'bg-cyan-500/20 text-blue-700 border-cyan-500/50'
              }`}
            >
              {isCurrentReversed ? 'POLARITY: REVERSED (-)' : 'POLARITY: FORWARD (+)'}
            </button>
          </div>

          <button
            onClick={() => {
              setObservations((prev) => [
                ...prev,
                {
                  id: prev.length + 1,
                  current: effectiveCurrent,
                  distanceCm: radialDistanceCm,
                  wireFieldMicroT: Number(wireFieldMicroT.toFixed(1)),
                  deflectionAngleDeg: Number(deflectionAngleDeg.toFixed(1)),
                },
              ]);
            }}
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Record Deflection Reading
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Conductor Field (B)</span>
              <span className="text-base font-bold text-blue-700">{wireFieldMicroT.toFixed(1)} μT</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Compass Deflection (θ)</span>
              <span className="text-base font-bold text-emerald-400">{deflectionAngleDeg.toFixed(1)}°</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Earth&apos;s Field (B_h)</span>
              <span className="text-base font-bold text-slate-700">{earthFieldMicroT} μT</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">tan(θ) Ratio</span>
              <span className="text-base font-bold text-amber-600">
                {Math.tan((Math.abs(deflectionAngleDeg) * Math.PI) / 180).toFixed(3)}
              </span>
            </div>
          </div>

          <div className="h-44 w-full bg-[rgba(248,250,252,0.9)] p-2 rounded-xl border border-white/5">
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'field', label: 'Flux B (μT)', color: '#00f5d4' },
                { key: 'deflection', label: 'Deflection (θ°)', color: '#eab308' },
              ]}
              xLabel="Sample Range"
              title="Values (μT / °) Telemetry"
            />
          </div>

          {observations.length > 0 && (
            <div className="p-2.5 bg-black/40 rounded-xl border border-white/5 max-h-36 overflow-y-auto">
              <div className="grid grid-cols-4 text-slate-500 font-bold border-b border-white/10 pb-1">
                <span>I (A)</span>
                <span>r (cm)</span>
                <span>B (μT)</span>
                <span>Deflection</span>
              </div>
              {observations.map((o) => (
                <div key={o.id} className="grid grid-cols-4 text-blue-700 py-0.5">
                  <span>{o.current}A</span>
                  <span>{o.distanceCm}cm</span>
                  <span>{o.wireFieldMicroT}</span>
                  <span className="text-emerald-400 font-bold">{o.deflectionAngleDeg}°</span>
                </div>
              ))}
            </div>
          )}
        </div>
      }
    />
  );
}
