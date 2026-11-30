'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Sound3DViewport } from '@/components/labs/Sound3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, Download, Radio, Volume2, ShieldAlert, Timer } from 'lucide-react';

interface EchoRecord {
  temperatureC: number;
  wallDistanceM: number;
  speedOfSound: number;
  twoWayDistanceM: number;
  echoDelayMs: number;
  isAudibleEcho: boolean;
}

export default function EchoPropagationLabPage() {
  const [temperatureC, setTemperatureC] = useState<number>(20); // Celsius
  const [wallDistanceM, setWallDistanceM] = useState<number>(25); // Target reflecting wall distance (m)
  const [soundFrequencyHz, setSoundFrequencyHz] = useState<number>(1000); // Pulse frequency Hz
  const [pulseDurationMs, setPulseDurationMs] = useState<number>(10); // Pulse duration ms

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(0.2); // Slow motion to observe wavefront
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');
  const [observations, setObservations] = useState<EchoRecord[]>([]);

  // Scientific Sound Speed Equation in Air:
  // v = 331.3 * sqrt(1 + T / 273.15) m/s
  const speedOfSound = 331.3 * Math.sqrt(1 + temperatureC / 273.15);

  // Total two-way propagation distance 2d
  const twoWayDistanceM = 2 * wallDistanceM;

  // Echo delay time: Delta t = 2d / v (in seconds and milliseconds)
  const echoDelaySec = twoWayDistanceM / speedOfSound;
  const echoDelayMs = echoDelaySec * 1000;

  // Human ear persistence of hearing threshold: Delta t >= 0.1 s (100 ms)
  // Minimum distance for distinct audible echo: d_min = v * 0.1 / 2 = 0.05 * v (approx 17.2 m at 20°C)
  const minEchoDistanceM = (speedOfSound * 0.1) / 2;
  const isAudibleEcho = echoDelayMs >= 100;

  // Telemetry Chart: Echo Delay (ms) vs Distance (m) across range 5m to 50m
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let d = 5; d <= 50; d += 2.5) {
      const dtMs = ((2 * d) / speedOfSound) * 1000;
      points.push({
        t: d, // X-axis: Wall distance (m)
        delayMs: Number(dtMs.toFixed(1)),
        thresholdMs: 100, // Persistence limit line
      });
    }
    return points;
  }, [speedOfSound]);

  const recordObservation = () => {
    const rec: EchoRecord = {
      temperatureC,
      wallDistanceM,
      speedOfSound: Number(speedOfSound.toFixed(1)),
      twoWayDistanceM,
      echoDelayMs: Number(echoDelayMs.toFixed(1)),
      isAudibleEcho,
    };
    setObservations([...observations, rec]);
  };

  return (
    <ExperimentWorkspace
      title="Acoustic Echo Ranging & Wave Propagation"
      category="Class 9 / Sound & Wave Acoustics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setTemperatureC(20);
        setWallDistanceM(25);
        setSoundFrequencyHz(1000);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Investigate acoustic reflection, measure the speed of sound via pulse-echo time-of-flight, and verify human ear persistence threshold (0.1 s) for discrete echo perception.',
        governingEquations: [
          'Speed of sound in air: v = 331.3 · √(1 + T / 273.15) m/s',
          'Two-way echo distance: 2d = v · Δt',
          'Echo time delay: Δt = 2d / v',
          'Minimum distance for discrete echo: d_min = (v · 0.1 s) / 2 ≈ 17.2 m (at 20°C)',
        ],
        procedureSteps: [
          'Set ambient temperature T to evaluate temperature dependence of atmospheric acoustic velocity.',
          'Position sound generator (clap / acoustic transducer) and reflecting cliff face / concrete obstacle.',
          'Emit a sharp acoustic wave packet and trigger the virtual microsecond oscilloscope.',
          'Measure the transit time Δt between incident impulse peak and reflected echo return peak.',
          'Observe the transition below 17.2 m where sound reverberates rather than forming a distinct echo.',
        ],
        apparatusList: [
          'High-speed acoustic impulse transducer & omnidirectional condenser microphone',
          'Dual-channel digital storage oscilloscope with peak time-cursor',
          'Adjustable acoustic reflecting barrier wall with laser distance meter',
          'Precision digital hygrometer and platinum resistance temperature probe',
        ],
        realWorldApplication:
          'SONAR seabed bathymetry and submarine tracking, RADAR/LIDAR time-of-flight ranging, obstetric ultrasound imaging, and bat echolocation navigation.',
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
          <color attach="background" args={['#080e1a']} />
          <ambientLight intensity={0.5} />
          <directionalLight
            position={[5, 8, 5]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-4, 3, -2]} intensity={0.4} color="#38bdf8" />
          <Sound3DViewport
            frequency={soundFrequencyHz}
            amplitude={1.0}
            harmonics={2}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-blue-600">
                <Sliders className="w-4 h-4" /> Acoustic Parameters
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Reflector Wall Distance (d)</span>
                <span className="font-mono text-white font-bold">{wallDistanceM.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                step={0.5}
                value={wallDistanceM}
                onChange={(e) => setWallDistanceM(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                <span>5 m (Reverberation)</span>
                <span className="text-amber-600">17.2 m (Threshold)</span>
                <span>50 m</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Ambient Air Temperature (T)</span>
                <span className="font-mono text-white">{temperatureC}°C</span>
              </div>
              <input
                type="range"
                min={-20}
                max={50}
                step={1}
                value={temperatureC}
                onChange={(e) => setTemperatureC(parseInt(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Impulse Frequency (f)</span>
                <span className="font-mono text-white">{soundFrequencyHz} Hz</span>
              </div>
              <input
                type="range"
                min={200}
                max={2500}
                step={50}
                value={soundFrequencyHz}
                onChange={(e) => setSoundFrequencyHz(parseInt(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border transition-all text-xs ${
              isAudibleEcho
                ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-600'
                : 'border-amber-500/40 bg-amber-950/20 text-amber-600'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              <Radio className="w-4 h-4" />
              {isAudibleEcho ? 'Distinct Echo Discernible' : 'Persistence Overlap (Reverberation)'}
            </div>
            <p className="text-[11px] mt-1 text-slate-700">
              {isAudibleEcho
                ? `Delay of ${echoDelayMs.toFixed(1)} ms exceeds human persistence limit (100 ms). Ear clearly separates reflected sound from original clap.`
                : `Delay of ${echoDelayMs.toFixed(1)} ms is under 100 ms. Direct sound and reflected wave merge together causing acoustic reverberation.`}
            </p>
          </div>

          <button
            onClick={recordObservation}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-blue-700 border border-cyan-500/40 font-semibold text-xs transition-all shadow-lg shadow-cyan-950/40"
          >
            <Plus className="w-4 h-4" /> Record Echo Ranging Data
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Speed of Sound (v)
              </span>
              <span className="text-xl font-bold font-mono text-blue-700">
                {speedOfSound.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">m/s</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">at {temperatureC}°C</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Echo Return Delay (Δt)
              </span>
              <span className="text-xl font-bold font-mono text-amber-600">
                {echoDelayMs.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">ms</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {(echoDelaySec).toFixed(3)} s
              </span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Two-Way Travel (2d)
              </span>
              <span className="text-xl font-bold font-mono text-sky-300">
                {twoWayDistanceM.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">m</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Out & back path</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Min Echo Distance (d_min)
              </span>
              <span className="text-xl font-bold font-mono text-emerald-600">
                {minEchoDistanceM.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">m</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">for 0.1s delay</span>
            </div>
          </div>
        

          <div className="h-64 rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="text-xs font-medium text-slate-500 mb-2 block">
              Echo Return Delay (ms) vs Reflector Distance (m) [Horizontal line: 100 ms limit]
            </span>
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'delayMs', color: '#06b6d4', label: 'Echo Delay (ms)' },
                { key: 'thresholdMs', color: '#f59e0b', label: 'Hearing Threshold (100 ms)' },
              ]}
              title="Echo Return Delay vs Distance"
              xLabel="Distance (m)"
            />
          </div>

          {observations.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Acoustic Echo Observations ({observations.length})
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
                      <th className="p-1.5">Temp (°C)</th>
                      <th className="p-1.5">Distance (m)</th>
                      <th className="p-1.5">Speed (m/s)</th>
                      <th className="p-1.5">2d Path (m)</th>
                      <th className="p-1.5">Delay (ms)</th>
                      <th className="p-1.5">Echo Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {observations.map((obs, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="p-1.5">{obs.temperatureC}</td>
                        <td className="p-1.5 text-blue-700">{obs.wallDistanceM}</td>
                        <td className="p-1.5 text-slate-700">{obs.speedOfSound}</td>
                        <td className="p-1.5">{obs.twoWayDistanceM}</td>
                        <td className="p-1.5 text-amber-600">{obs.echoDelayMs}</td>
                        <td className="p-1.5 font-semibold">
                          <span
                            className={
                              obs.isAudibleEcho ? 'text-emerald-400' : 'text-amber-600'
                            }
                          >
                            {obs.isAudibleEcho ? 'Distinct Echo' : 'Reverberation'}
                          </span>
                        </td>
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
