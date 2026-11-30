'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Pendulum3DViewport } from '@/components/labs/Pendulum3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Sliders, Plus, Clock, Play, RotateCcw } from 'lucide-react';

export default function PeriodicMotionTimekeepingLabPage() {
  const [stringLengthM, setStringLengthM] = useState<number>(1.0); // 1 meter length
  const [bobMassKg, setBobMassKg] = useState<number>(0.5); // kg
  const [initialAngleDeg, setInitialAngleDeg] = useState<number>(15.0); // Small angle (< 20°)
  const [gravityMps2, setGravityMps2] = useState<number>(9.81);
  const [oscillationCount, setOscillationCount] = useState<number>(20);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Interactive Live Oscillation & Cycle Counting State
  const [currentCycle, setCurrentCycle] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [isCycleRunning, setIsCycleRunning] = useState<boolean>(true);
  const [liveTheta, setLiveTheta] = useState<number>((15 * Math.PI) / 180);

  const [observations, setObservations] = useState<Array<{
    id: number;
    length: number;
    mass: number;
    timeFor20: number;
    periodT: number;
    tSquared: number;
    calcGravity: number;
  }>>([]);

  // Galilean small-angle time period: T = 2 * pi * sqrt(L / g)
  const theoreticalPeriodT = 2.0 * Math.PI * Math.sqrt(stringLengthM / gravityMps2);
  const totalTimeForN = theoreticalPeriodT * oscillationCount;
  const tSquared = theoreticalPeriodT * theoreticalPeriodT;
  const frequencyHz = 1.0 / theoreticalPeriodT;

  // Active Pendulum Oscillation Animation Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000) * timeScale;
      lastTime = now;

      if (isPlaying || isCycleRunning) {
        setElapsedTime((prev) => {
          const newTime = prev + dt;
          // Calculate live oscillation angle: theta(t) = theta0 * cos(omega * t)
          const omega = Math.sqrt(gravityMps2 / stringLengthM);
          const thetaRad = ((initialAngleDeg * Math.PI) / 180) * Math.cos(omega * newTime);
          setLiveTheta(thetaRad);

          // Update full cycle count
          const completedCycles = Math.floor(newTime / theoreticalPeriodT);
          setCurrentCycle(completedCycles);

          // If tracking 20-cycle trial and reached target
          if (isCycleRunning && completedCycles >= oscillationCount) {
            setIsCycleRunning(false);
            const recordedTime = Number((completedCycles * theoreticalPeriodT).toFixed(2));
            const calcG = (4.0 * Math.PI * Math.PI * stringLengthM) / ((recordedTime / completedCycles) ** 2);
            setObservations((prevObs) => [
              ...prevObs,
              {
                id: prevObs.length + 1,
                length: stringLengthM,
                mass: bobMassKg,
                timeFor20: recordedTime,
                periodT: Number((recordedTime / completedCycles).toFixed(3)),
                tSquared: Number(((recordedTime / completedCycles) ** 2).toFixed(3)),
                calcGravity: Number(calcG.toFixed(2)),
              },
            ]);
          }

          return newTime;
        });
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, isCycleRunning, timeScale, gravityMps2, stringLengthM, initialAngleDeg, theoreticalPeriodT, oscillationCount, bobMassKg]);

  const handleStart20CycleTrial = () => {
    setElapsedTime(0);
    setCurrentCycle(0);
    setIsCycleRunning(true);
    setIsPlaying(true);
  };

  const chartData: DataPoint[] = [
    { t: 0.5, period: Number((2 * Math.PI * Math.sqrt(0.5 / 9.81)).toFixed(2)) },
    { t: 1.0, period: Number((2 * Math.PI * Math.sqrt(1.0 / 9.81)).toFixed(2)) },
    { t: 1.5, period: Number((2 * Math.PI * Math.sqrt(1.5 / 9.81)).toFixed(2)) },
    { t: 2.0, period: Number((2 * Math.PI * Math.sqrt(2.0 / 9.81)).toFixed(2)) },
    { t: 2.5, period: Number((2 * Math.PI * Math.sqrt(2.5 / 9.81)).toFixed(2)) },
  ];

  return (
    <ExperimentWorkspace
      title="Periodic Motion, Time Measurement & Galileo's Pendulum"
      category="Class 7 / Oscillations & Timekeeping"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setStringLengthM(1.0);
        setBobMassKg(0.5);
        setInitialAngleDeg(15.0);
        setElapsedTime(0);
        setCurrentCycle(0);
        setIsCycleRunning(false);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Demonstrate isochronism of the simple pendulum: the period of oscillation depends strictly on length L and gravitational field g, remaining invariant with respect to bob mass m and small amplitude angles.',
        governingEquations: [
          'Galilean period formula: T = 2π√(L/g)',
          'Frequency of oscillation: f = 1/T',
          'Period squared: T² = (4π²/g) · L',
          'Gravitational acceleration determination: g = 4π²L / T²',
        ],
        procedureSteps: [
          'Set the pendulum length to a known reference (e.g., 1.0 m).',
          'Displace the bob by a small angle (< 20°) to ensure simple harmonic motion.',
          'Click "Start 20-Cycle Trial" and watch the bob complete all 20 oscillations.',
          'The system automatically logs the trial into the observation table once 20 cycles are complete.',
        ],
        apparatusList: [
          'Rigid gantry support stand with knife-edge suspension clamp',
          'Inextensible braided suspension fiber with length adjuster',
          'Turned brass spherical pendulum bob',
          'Precision digital photogate timer',
        ],
        realWorldApplication:
          'Pendulum clock escapement regulation, seismograph acceleration sensing, and localized gravimetric surveys.',
      }}
      viewport3D={
        <Canvas shadows camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }} className="w-full h-full">
          <Pendulum3DViewport
            length={stringLengthM * 2.2}
            mass={bobMassKg}
            theta={liveTheta}
            tangentialVelocity={0}
            tension={bobMassKg * gravityMps2}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                SUSPENSION LENGTH (L)
              </span>
              <span className="font-bold text-blue-700">{stringLengthM.toFixed(2)} m</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.05"
              value={stringLengthM}
              onChange={(e) => setStringLengthM(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                BOB MASS (m)
              </span>
              <span className="font-bold text-amber-600">{bobMassKg.toFixed(2)} kg</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.1"
              value={bobMassKg}
              onChange={(e) => setBobMassKg(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                RELEASE ANGLE (θ₀)
              </span>
              <span className="font-bold text-rose-300">{initialAngleDeg.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min="5"
              max="25"
              step="1"
              value={initialAngleDeg}
              onChange={(e) => setInitialAngleDeg(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* ACTIVE 20-CYCLE TRIAL BUTTON */}
          <button
            onClick={handleStart20CycleTrial}
            className={`w-full py-2.5 font-bold rounded-lg transition flex items-center justify-center gap-2 ${
              isCycleRunning
                ? 'bg-amber-600 text-white animate-pulse'
                : 'bg-cyan-600 hover:bg-cyan-500 text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            {isCycleRunning
              ? `Counting Cycle ${currentCycle} / ${oscillationCount}...`
              : `Start & Log ${oscillationCount}-Cycle Trial`}
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Current Cycle</span>
              <span className="text-base font-bold text-emerald-400">
                {currentCycle} / {oscillationCount}
              </span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Elapsed Time</span>
              <span className="text-base font-bold text-blue-700">{elapsedTime.toFixed(2)} s</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Period (T)</span>
              <span className="text-base font-bold text-amber-600">{theoreticalPeriodT.toFixed(3)} s</span>
            </div>
          </div>

          {/* Observation Records Table */}
          {observations.length > 0 && (
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5 overflow-x-auto">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                LOGGED 20-CYCLE TRIALS
              </span>
              <table className="w-full text-[11px] text-left">
                <thead>
                  <tr className="border-b border-white/10 text-slate-500">
                    <th className="pb-1">Trial</th>
                    <th className="pb-1">Length (m)</th>
                    <th className="pb-1">Time for 20 (s)</th>
                    <th className="pb-1">Period T (s)</th>
                    <th className="pb-1">T² (s²)</th>
                    <th className="pb-1">Calc g (m/s²)</th>
                  </tr>
                </thead>
                <tbody>
                  {observations.map((obs) => (
                    <tr key={obs.id} className="border-b border-white/5">
                      <td className="py-1 text-blue-600">#{obs.id}</td>
                      <td className="py-1">{obs.length}</td>
                      <td className="py-1 text-emerald-600">{obs.timeFor20}</td>
                      <td className="py-1">{obs.periodT}</td>
                      <td className="py-1">{obs.tSquared}</td>
                      <td className="py-1 font-bold text-amber-600">{obs.calcGravity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      }
    />
  );
}
