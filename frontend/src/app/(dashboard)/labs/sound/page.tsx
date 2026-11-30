'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Sound3DViewport } from '@/components/labs/Sound3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Volume2 } from 'lucide-react';

export default function SoundLabPage() {
  const [frequencyHz, setFrequencyHz] = useState<number>(440); // 440 Hz (Standard Concert A)
  const [amplitude, setAmplitude] = useState<number>(0.8);
  const [harmonics, setHarmonics] = useState<number>(1); // Fundamental mode

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const soundSpeed = 343; // m/s in air at 20°C
  const wavelengthM = soundSpeed / Math.max(20, frequencyHz);
  const periodMs = (1000 / frequencyHz);

  // Oscilloscope time-domain waveform data
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    // sample over 5 ms window
    for (let tMs = 0; tMs <= 5.0; tMs += 0.05) {
      const omega = 2 * Math.PI * (frequencyHz / 1000);
      let y = 0;
      for (let h = 1; h <= harmonics; h++) {
        y += (amplitude / h) * Math.sin(h * omega * tMs);
      }
      points.push({
        t: Number(tMs.toFixed(2)),
        waveform: Number(y.toFixed(3)),
      });
    }
    return points;
  }, [frequencyHz, amplitude, harmonics]);

  return (
    <ExperimentWorkspace
      title="Acoustic Waves, Resonance & Oscilloscope"
      category="Class 8 / Sound Physics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setFrequencyHz(440);
        setAmplitude(0.8);
        setHarmonics(1);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate acoustic sound waves: pitch (frequency f), loudness (amplitude A), timbre (harmonic overtone superposition), and standing wave resonance in musical strings and acoustic air columns.',
        governingEquations: [
          'Wave speed in air: v = f · λ (≈ 343 m/s at 20°C)',
          'Wave period: T = 1 / f',
          'Harmonics on fixed string: f_n = n · (v / 2L) for n = 1, 2, 3...',
          'Loudness (sound level): β = 10 · log₁₀(I / I₀) dB',
        ],
        procedureSteps: [
          'Vary the acoustic frequency from 100 Hz (bass) up to 1000 Hz (treble) and observe period compression on the oscilloscope.',
          'Adjust amplitude to see loudness scaling proportional to acoustic wave energy.',
          'Inject higher-order harmonics (n = 2, 3, 4) to visualize timbre alteration from pure sine to complex musical tones.',
          'Inspect the standing wave node and antinode positions along the resonating string.',
        ],
        apparatusList: [
          'Precision digital signal audio frequency generator',
          'Sonometer resonance box with tension pulley weights',
          'Dual-trace digital storage oscilloscope (DSO)',
          'Calibrated condenser microphone sensor probe',
        ],
        realWorldApplication:
          'Musical instrument tuning (violins, guitars, pianos), ultrasound medical echolocation, architectural concert hall acoustic design, and active noise control headsets.',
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
          <Sound3DViewport
            frequency={frequencyHz}
            amplitude={amplitude}
            harmonics={harmonics}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Musical Pitch Notes Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              STANDARD MUSICAL CONCERT PITCHES
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: 'C4 (261Hz)', f: 261.6 },
                { name: 'E4 (329Hz)', f: 329.6 },
                { name: 'G4 (392Hz)', f: 392.0 },
                { name: 'A4 (440Hz)', f: 440.0 },
                { name: 'C5 (523Hz)', f: 523.3 },
                { name: 'A5 (880Hz)', f: 880.0 },
              ].map((p) => (
                <button
                  key={p.name}
                  onClick={() => setFrequencyHz(p.f)}
                  className={`p-1.5 rounded border transition-colors ${
                    frequencyHz === p.f
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Frequency (Pitch)</span>
                <span className="text-blue-600 font-bold">{frequencyHz.toFixed(1)} Hz</span>
              </div>
              <input
                type="range"
                min="100"
                max="1200"
                step="10"
                value={frequencyHz}
                onChange={(e) => setFrequencyHz(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Amplitude (Loudness)</span>
                <span className="text-purple-600 font-bold">{amplitude.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={amplitude}
                onChange={(e) => setAmplitude(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Harmonics Count (Timbre)</span>
                <span className="text-amber-600 font-bold">n = {harmonics}</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={harmonics}
                onChange={(e) => setHarmonics(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              ACOUSTIC SENSOR READOUTS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">WAVELENGTH (λ)</span>
                <span className="text-blue-700 font-bold text-sm">{(wavelengthM * 100).toFixed(1)} cm</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">WAVE PERIOD (T)</span>
                <span className="text-purple-600 font-bold text-sm">{periodMs.toFixed(2)} ms</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">SOUND SPEED (v)</span>
                <span className="text-slate-700 font-bold text-sm">343 m/s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">AUDIO BAND</span>
                <span className="text-emerald-400 font-bold text-sm">AUDIBLE SPECTRUM</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="w-full h-full">
          <RealtimeTelemetryChart
            title="DIGITAL OSCILLOSCOPE TIME-DOMAIN WAVEFORM V(t)"
            data={chartData}
            height={130}
            series={[{ key: 'waveform', label: 'Signal Amplitude (V)', color: '#00f5d4' }]}
            xLabel="Time (ms)"
          />
        </div>
      }
    />
  );
}
