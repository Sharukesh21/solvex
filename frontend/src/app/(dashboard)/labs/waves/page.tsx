'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Waves3DViewport } from '@/components/labs/Waves3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Waves, Sparkles, Activity, Gauge, Plus } from 'lucide-react';

export default function WavesLabPage() {
  // Wave parameters
  const [amplitude1, setAmplitude1] = useState<number>(0.8);
  const [amplitude2, setAmplitude2] = useState<number>(0.8);
  const [frequency1, setFrequency1] = useState<number>(1.5);
  const [frequency2, setFrequency2] = useState<number>(1.5);
  const [wavelength, setWavelength] = useState<number>(2.0);
  const [sourceSpacing, setSourceSpacing] = useState<number>(3.0);
  const [phaseDiffDeg, setPhaseDiffDeg] = useState<number>(0);
  const [waveSpeed, setWaveSpeed] = useState<number>(3.0);
  const [damping, setDamping] = useState<number>(0.04);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Real-time telemetry buffer
  const [telemetryHistory, setTelemetryHistory] = useState<DataPoint[]>([]);

  // Simulation accumulator loop for chart stream
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let t = 0;
    const dt = 0.033; // ~30Hz chart sampling

    const loop = () => {
      t += dt * timeScale;
      const k = (2 * Math.PI) / wavelength;
      const omega1 = 2 * Math.PI * frequency1;
      const omega2 = 2 * Math.PI * frequency2;
      const phaseRad = (phaseDiffDeg * Math.PI) / 180;
      const sHalf = sourceSpacing / 2;

      // Center point (x=0, y=0)
      const rCenter = sHalf;
      const zCenter =
        amplitude1 * Math.sin(k * rCenter - omega1 * t) +
        amplitude2 * Math.sin(k * rCenter - omega2 * t + phaseRad);

      // Off-center node/antinode probe at (x = wavelength / 4, y = 0)
      const xProbe = wavelength / 4;
      const r1Probe = Math.abs(xProbe + sHalf);
      const r2Probe = Math.abs(xProbe - sHalf);
      const zProbe =
        amplitude1 * Math.sin(k * r1Probe - omega1 * t) +
        amplitude2 * Math.sin(k * r2Probe - omega2 * t + phaseRad);

      // Energy density approx: E ∝ A^2 * ω^2
      const totalEnergy = 0.5 * (amplitude1 ** 2 * omega1 ** 2 + amplitude2 ** 2 * omega2 ** 2);

      setTelemetryHistory((prev) => {
        const newPt: DataPoint = {
          t: Number(t.toFixed(2)),
          centerZ: Number(zCenter.toFixed(2)),
          probeZ: Number(zProbe.toFixed(2)),
          energy: Number(totalEnergy.toFixed(1)),
        };
        const next = [...prev, newPt];
        return next.length > 100 ? next.slice(-100) : next;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, amplitude1, amplitude2, frequency1, frequency2, wavelength, sourceSpacing, phaseDiffDeg, timeScale]);

  const handleReset = () => {
    setTelemetryHistory([]);
  };

  // Derived physics values
  const kVal = ((2 * Math.PI) / wavelength).toFixed(2);
  const periodVal = (1 / Math.max(0.01, frequency1)).toFixed(3);
  const phaseRad = ((phaseDiffDeg * Math.PI) / 180).toFixed(2);
  const isConstructive = Math.abs(phaseDiffDeg % 360) < 15;
  const isDestructive = Math.abs((phaseDiffDeg % 360) - 180) < 15;

  return (
    <ExperimentWorkspace
      title="Wave Superposition & Resonance Bench"
      category="Wave & Optical Physics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={handleReset}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate constructive and destructive interference patterns produced by two coherent wave oscillators. Analyze spatial node/antinode geometries, phase offsets, and energy conservation across the medium.',
        governingEquations: [
          'Wave equation: z(r, t) = A · sin(k·r - ω·t + φ)',
          'Wavenumber & frequency: k = 2π / λ,  ω = 2π·f',
          'Superposition: z_total(x, y, t) = z₁(r₁, t) + z₂(r₂, t)',
          'Constructive condition: Δr = n·λ  (Phase = 2nπ)',
          'Destructive condition: Δr = (n + ½)·λ  (Phase = (2n+1)π)',
          'Wave speed relation: v = f · λ',
        ],
        procedureSteps: [
          'Set equal amplitudes (A₁ = A₂) and frequencies (f₁ = f₂) to establish a coherent interference pattern.',
          'Vary phase difference φ from 0° (constructive central antinode) to 180° (destructive central node line).',
          'Adjust source separation (d) to observe how fringe spacing scales inversely with emitter spacing.',
          'Observe the real-time amplitude telemetry at the center vs off-center spatial probe.',
        ],
        apparatusList: [
          'Precision digital ripple tank with dual piezoelectric agitators',
          'Adjustable frequency function generator (0.5 – 5.0 Hz)',
          'Synchronized stroboscopic illumination system',
          'High-speed wave height sensor array',
        ],
        realWorldApplication:
          'Acoustic noise cancellation, phased-array radar/sonar beamforming, gravitational wave interferometry (LIGO), and anti-reflective optical coatings.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 16, 0.1]
                : cameraPreset === 'front'
                ? [0, 2, 16]
                : [8, 10, 12],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Waves3DViewport
            amplitude1={amplitude1}
            amplitude2={amplitude2}
            frequency1={frequency1}
            frequency2={frequency2}
            wavelength={wavelength}
            sourceSpacing={sourceSpacing}
            phaseDiff={(phaseDiffDeg * Math.PI) / 180}
            waveSpeed={waveSpeed}
            damping={damping}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Phase Preset Shortcuts */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block mb-2">
              INTERFERENCE REGIME
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <button
                onClick={() => setPhaseDiffDeg(0)}
                className={`p-2 rounded border transition-colors ${
                  phaseDiffDeg === 0
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                CONSTRUCTIVE (0°)
              </button>
              <button
                onClick={() => setPhaseDiffDeg(180)}
                className={`p-2 rounded border transition-colors ${
                  phaseDiffDeg === 180
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                DESTRUCTIVE (180°)
              </button>
            </div>
          </div>

          {/* Wave Tuning Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Amplitude A₁ / A₂</span>
                <span className="text-blue-600 font-bold">{amplitude1.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={amplitude1}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setAmplitude1(val);
                  setAmplitude2(val);
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Frequency (f)</span>
                <span className="text-blue-600 font-bold">{frequency1.toFixed(1)} Hz</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.5"
                step="0.1"
                value={frequency1}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFrequency1(val);
                  setFrequency2(val);
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Wavelength (λ)</span>
                <span className="text-blue-600 font-bold">{wavelength.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="4.0"
                step="0.1"
                value={wavelength}
                onChange={(e) => setWavelength(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Source Spacing (d)</span>
                <span className="text-blue-600 font-bold">{sourceSpacing.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="6.0"
                step="0.2"
                value={sourceSpacing}
                onChange={(e) => setSourceSpacing(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Phase Offset (φ)</span>
                <span className="text-purple-600 font-bold">{phaseDiffDeg}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="360"
                step="5"
                value={phaseDiffDeg}
                onChange={(e) => setPhaseDiffDeg(parseInt(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Digital Telemetry Sensor Box */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              WAVE DYNAMICS TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">WAVENUMBER (k)</span>
                <span className="text-blue-700 font-bold text-sm">{kVal} rad/m</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">WAVE PERIOD (T)</span>
                <span className="text-blue-700 font-bold text-sm">{periodVal} s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">PROPAGATION SPEED</span>
                <span className="text-emerald-600 font-bold text-sm">
                  {(frequency1 * wavelength).toFixed(2)} m/s
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">INTERFERENCE TYPE</span>
                <span
                  className={`font-bold text-sm ${
                    isConstructive
                      ? 'text-emerald-400'
                      : isDestructive
                      ? 'text-rose-400'
                      : 'text-amber-600'
                  }`}
                >
                  {isConstructive ? 'CONSTRUCTIVE' : isDestructive ? 'DESTRUCTIVE' : 'INTERMEDIATE'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="CENTER vs OFF-CENTER WAVE DISPLACEMENT"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'centerZ', label: 'Center (0,0) (m)', color: '#00f5d4' },
              { key: 'probeZ', label: 'Probe (λ/4, 0) (m)', color: '#a855f7' },
            ]}
          />
          <RealtimeTelemetryChart
            title="WAVE ENERGY DENSITY ESTIMATE"
            data={telemetryHistory}
            height={130}
            series={[{ key: 'energy', label: 'Energy Density (J/m²)', color: '#38bdf8' }]}
          />
        </div>
      }
    />
  );
}
