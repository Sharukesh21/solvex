'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Pendulum3DViewport } from '@/components/labs/Pendulum3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import {
  stepPendulumRK4,
  theoreticalPeriod,
  PendulumParams,
} from '@/lib/physics/pendulumEngine';
import { Activity, Gauge, Zap, Plus, Trash2, Download } from 'lucide-react';

interface ObservationRecord {
  id: string;
  length: number;
  mass: number;
  gravity: number;
  measuredPeriod: number;
  theoreticalPeriod: number;
  errorPercent: number;
  maxVelocity: number;
}

export default function CalibratedPendulumLabPage() {
  // Physical parameters
  const [length, setLength] = useState<number>(2.0); // meters
  const [mass, setMass] = useState<number>(1.0); // kg
  const [gravity, setGravity] = useState<number>(9.81); // m/s^2
  const [initialAngleDeg, setInitialAngleDeg] = useState<number>(35); // degrees
  const [damping, setDamping] = useState<number>(0.03); // viscous damping

  // Engine playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Dynamic simulation telemetry
  const [currentTheta, setCurrentTheta] = useState<number>((35 * Math.PI) / 180);
  const [tangentialV, setTangentialV] = useState<number>(0);
  const [currentTension, setCurrentTension] = useState<number>(mass * gravity);
  const [kineticE, setKineticE] = useState<number>(0);
  const [potentialE, setPotentialE] = useState<number>(0);
  const [simTime, setSimTime] = useState<number>(0);

  // High-frequency telemetry history buffer for charts
  const [telemetryHistory, setTelemetryHistory] = useState<DataPoint[]>([]);
  const [observations, setObservations] = useState<ObservationRecord[]>([]);

  // Simulation physics ref state
  const stateRef = useRef({
    theta: (35 * Math.PI) / 180,
    omega: 0,
    t: 0,
  });

  // Track zero-crossings for measured period calculation
  const periodTrackerRef = useRef<{
    lastCrossTime: number | null;
    measuredPeriods: number[];
  }>({
    lastCrossTime: null,
    measuredPeriods: [],
  });
  const [measuredPeriods, setMeasuredPeriods] = useState<number[]>([]);

  // Reset simulation function
  const handleReset = useCallback(() => {
    setIsPlaying(false);
    const rad = (initialAngleDeg * Math.PI) / 180;
    stateRef.current = { theta: rad, omega: 0, t: 0 };
    periodTrackerRef.current = { lastCrossTime: null, measuredPeriods: [] };
    setMeasuredPeriods([]);

    setCurrentTheta(rad);
    setTangentialV(0);
    setSimTime(0);
    setKineticE(0);
    const h = length * (1 - Math.cos(rad));
    setPotentialE(mass * gravity * h);
    setCurrentTension(mass * gravity * Math.cos(rad));
    setTelemetryHistory([]);
  }, [initialAngleDeg, length, mass, gravity]);

  // Handle parameter changes that require reset
  useEffect(() => {
    const id = requestAnimationFrame(() => handleReset());
    return () => cancelAnimationFrame(id);
  }, [initialAngleDeg, length, mass, gravity, handleReset]);

  // Numerical RK4 Solver Animation Loop (60 FPS)
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      const deltaSec = Math.min(0.05, (timestamp - lastTimestamp) / 1000) * timeScale;
      lastTimestamp = timestamp;

      // Sub-stepping for higher numerical accuracy
      const subSteps = 4;
      const subDt = deltaSec / subSteps;
      let currentState = stateRef.current;
      let latestOutput = null;

      const params: PendulumParams = { length, mass, gravity, damping };

      for (let s = 0; s < subSteps; s++) {
        latestOutput = stepPendulumRK4(currentState, params, subDt);
        currentState = {
          theta: latestOutput.theta,
          omega: latestOutput.omega,
          t: latestOutput.t,
        };
      }

      stateRef.current = currentState;

      if (latestOutput) {
        setCurrentTheta(latestOutput.theta);
        setTangentialV(latestOutput.tangentialVelocity);
        setCurrentTension(latestOutput.tension);
        setKineticE(latestOutput.kineticEnergy);
        setPotentialE(latestOutput.potentialEnergy);
        setSimTime(latestOutput.t);

        // Period measurement through zero-crossing detection
        const prevTheta = currentState.theta - latestOutput.omega * subDt * subSteps;
        if (
          (prevTheta < 0 && latestOutput.theta >= 0) ||
          (prevTheta > 0 && latestOutput.theta <= 0)
        ) {
          const tracker = periodTrackerRef.current;
          if (tracker.lastCrossTime !== null) {
            const halfPeriod = latestOutput.t - tracker.lastCrossTime;
            if (halfPeriod > 0.1) {
              tracker.measuredPeriods.push(halfPeriod * 2);
              if (tracker.measuredPeriods.length > 5) tracker.measuredPeriods.shift();
              setMeasuredPeriods([...tracker.measuredPeriods]);
            }
          }
          tracker.lastCrossTime = latestOutput.t;
        }

        // Add to telemetry chart buffer (sample every ~50ms to keep 60fps buttery smooth)
        setTelemetryHistory((prev) => {
          const newPt: DataPoint = {
            t: Number(latestOutput.t.toFixed(2)),
            angleDeg: Number(((latestOutput.theta * 180) / Math.PI).toFixed(1)),
            velocity: Number(latestOutput.tangentialVelocity.toFixed(2)),
            ke: Number(latestOutput.kineticEnergy.toFixed(2)),
            pe: Number(latestOutput.potentialEnergy.toFixed(2)),
            te: Number(latestOutput.totalEnergy.toFixed(2)),
          };
          const next = [...prev, newPt];
          return next.length > 120 ? next.slice(-120) : next;
        });
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, length, mass, gravity, damping, timeScale]);

  // Theoretical Period calculation
  const tTheoretical = theoreticalPeriod(length, gravity);

  // Average measured period
  const tMeasured =
    measuredPeriods.length > 0
      ? measuredPeriods.reduce((a, b) => a + b, 0) /
        measuredPeriods.length
      : tTheoretical;

  const currentPercentError =
    tTheoretical > 0 ? Math.abs((tMeasured - tTheoretical) / tTheoretical) * 100 : 0;

  // Log current reading to observations table
  const handleLogObservation = () => {
    const record: ObservationRecord = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(observations.length + 1),
      length,
      mass,
      gravity,
      measuredPeriod: Number(tMeasured.toFixed(3)),
      theoreticalPeriod: Number(tTheoretical.toFixed(3)),
      errorPercent: Number(currentPercentError.toFixed(2)),
      maxVelocity: Number(Math.abs(tangentialV).toFixed(2)),
    };
    setObservations((prev) => [record, ...prev]);
  };

  // Export observations to PDF Report
  const handleExportPDF = () => {
    import('@/lib/reports/pdfReportGenerator').then(({ generateScientificLabReportPDF }) => {
      generateScientificLabReportPDF({
        title: 'Simple & Nonlinear Pendulum Mechanics',
        category: 'Mechanics & Oscillations Laboratory',
        objective:
          'Investigate simple harmonic and large-amplitude nonlinear oscillations of a simple pendulum. Quantify period dependence on string length, mass, and initial displacement angle, comparing theoretical approximations with Runge-Kutta (RK4) numerical integration.',
        governingEquations: [
          'd²θ/dt² + (b/mL)·dθ/dt + (g/L)·sin(θ) = 0',
          'T₀ = 2π √(L / g)',
          'T ≈ T₀ [1 + (1/16)θ₀² + (11/3072)θ₀⁴]',
          'E_total = ½ m (L dθ/dt)² + m g L (1 - cos θ)',
        ],
        apparatusList: [
          'High-precision rotary optical encoder gantry',
          'Tungsten-alloy calibrated spherical bob',
          'Inextensible low-inertia suspension wire',
          'Real-time optical velocity photogate',
        ],
        parameters: [
          { label: 'String Length (L)', value: length.toFixed(2), unit: 'm' },
          { label: 'Bob Mass (m)', value: mass.toFixed(2), unit: 'kg' },
          { label: 'Initial Angle (θ₀)', value: initialAngleDeg, unit: '°' },
          { label: 'Local Gravity (g)', value: gravity, unit: 'm/s²' },
          { label: 'Air Damping (b)', value: damping.toFixed(3), unit: 'N·s/m' },
        ],
        measurements: [
          { label: 'Measured Period (T)', value: tMeasured.toFixed(3), unit: 's' },
          { label: 'Theoretical Period (T₀)', value: tTheoretical.toFixed(3), unit: 's' },
          { label: 'Max Tangential Speed', value: Math.abs(tangentialV).toFixed(2), unit: 'm/s' },
          { label: 'String Tension (T)', value: currentTension.toFixed(2), unit: 'N' },
        ],
        observations: observations.map((o, idx) => ({
          Trial: idx + 1,
          'Length (m)': o.length,
          'Mass (kg)': o.mass,
          'T_meas (s)': o.measuredPeriod,
          'T_theo (s)': o.theoreticalPeriod,
          'Error (%)': o.errorPercent,
        })),
        percentError: currentPercentError,
      });
    });
  };

  return (
    <ExperimentWorkspace
      title="Simple & Nonlinear Pendulum Mechanics"
      category="Mechanics Research Laboratory"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={handleReset}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      onExportReport={handleExportPDF}
      theoryContent={{
        objective:
          'Investigate simple harmonic and large-amplitude nonlinear oscillations of a simple pendulum. Quantify period dependence on string length, mass, and initial displacement angle, comparing theoretical approximations with Runge-Kutta (RK4) numerical integration.',
        governingEquations: [
          'Nonlinear equation of motion: d²θ/dt² + (b/mL)·dθ/dt + (g/L)·sin(θ) = 0',
          'Small-angle approximation: T₀ = 2π √(L / g)',
          'Borda large-angle series: T ≈ T₀ [1 + (1/16)θ₀² + (11/3072)θ₀⁴ + ...]',
          'Energy conservation: E_total = ½ m (L dθ/dt)² + m g L (1 - cos θ)',
        ],
        procedureSteps: [
          'Configure initial parameters (Length L, Bob Mass m, Angle θ₀) via the Controls panel.',
          'Start simulation (SIMULATE) and observe the 3D apparatus, tension, and velocity vectors.',
          'Examine the real-time telemetry stream and compare kinetic vs potential energy oscillations.',
          'Note the zero-crossing period detector and verify whether period changes with mass vs length.',
          'Click "Log Observation" to capture tabular data and export findings for laboratory report analysis.',
        ],
        apparatusList: [
          'High-precision rotary optical encoder gantry',
          'Tungsten-alloy calibrated spherical bob',
          'Inextensible low-inertia suspension wire',
          'Real-time optical velocity gate',
        ],
        realWorldApplication:
          'Seismic isolators in skyscrapers, gravimeters for planetary oil exploration, and pendulum clocks (Foucault pendulum demonstrating Earth rotation).',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 1.5, 6]
                : cameraPreset === 'top'
                ? [0, 7, 0.1]
                : cameraPreset === 'instrument'
                ? [0, 2.8, 1.5]
                : [3.5, 2.5, 5],
            fov: 48,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Pendulum3DViewport
            length={length}
            mass={mass}
            theta={currentTheta}
            tangentialVelocity={tangentialV}
            tension={currentTension}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
            onAngleChange={(newRad) => {
              const deg = Math.round((newRad * 180) / Math.PI);
              setInitialAngleDeg(deg);
            }}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Preset Planetary Gravities */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block mb-2">
              GRAVITATIONAL FIELD (g)
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: 'Earth', val: 9.81 },
                { name: 'Moon', val: 1.62 },
                { name: 'Mars', val: 3.72 },
                { name: 'Jupiter', val: 24.79 },
                { name: 'Micro-g', val: 0.5 },
                { name: 'Vacuum 0g', val: 0.01 },
              ].map((env) => (
                <button
                  key={env.name}
                  onClick={() => setGravity(env.val)}
                  className={`p-1.5 rounded border transition-colors ${
                    gravity === env.val
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {env.name}
                </button>
              ))}
            </div>
          </div>

          {/* Parameters Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">String Length (L)</span>
                <span className="text-blue-600 font-bold">{length.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="4.0"
                step="0.05"
                value={length}
                onChange={(e) => setLength(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Bob Mass (m)</span>
                <span className="text-blue-600 font-bold">{mass.toFixed(2)} kg</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="5.0"
                step="0.1"
                value={mass}
                onChange={(e) => setMass(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Initial Angle (θ₀)</span>
                <span className="text-blue-600 font-bold">{initialAngleDeg}°</span>
              </div>
              <input
                type="range"
                min="5"
                max="85"
                step="1"
                value={initialAngleDeg}
                onChange={(e) => setInitialAngleDeg(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 block mt-0.5">
                {initialAngleDeg > 20 ? '⚠️ Non-linear regime (θ > 20°)' : '✓ Small-angle linear regime'}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Air Damping Coeff (b)</span>
                <span className="text-blue-600 font-bold">{damping.toFixed(3)} N·s/m</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.15"
                step="0.005"
                value={damping}
                onChange={(e) => setDamping(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Live Sensor Readouts */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              DIGITAL SENSOR INSTRUMENTS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">ANGULAR DISPLACEMENT</span>
                <span className="text-blue-700 font-bold text-sm">
                  {((currentTheta * 180) / Math.PI).toFixed(1)}°
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">TANGENTIAL VELOCITY</span>
                <span className="text-blue-700 font-bold text-sm">
                  {tangentialV.toFixed(2)} m/s
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">STRING TENSION (T)</span>
                <span className="text-purple-600 font-bold text-sm">
                  {currentTension.toFixed(2)} N
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MEASURED PERIOD (T)</span>
                <span className="text-emerald-600 font-bold text-sm">
                  {tMeasured.toFixed(3)} s
                </span>
              </div>
            </div>

            {/* Error Analysis Badge */}
            <div className="bg-cyan-950/30 border border-cyan-900/50 p-2 rounded flex justify-between items-center text-[10px]">
              <span className="text-slate-500">Theoretical T₀: {tTheoretical.toFixed(3)}s</span>
              <span className="text-emerald-400 font-bold">Δ: {currentPercentError.toFixed(2)}%</span>
            </div>

            <button
              onClick={handleLogObservation}
              className="w-full flex items-center justify-center gap-1.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/50 text-cyan-200 rounded font-semibold transition-colors mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              LOG OBSERVATION TRIAL
            </button>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          {/* Displacement & Velocity Chart */}
          <RealtimeTelemetryChart
            title="OSCILLATION KINEMATICS"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'angleDeg', label: 'Angle θ (°)', color: '#38bdf8' },
              { key: 'velocity', label: 'Velocity (m/s)', color: '#00f5d4' },
            ]}
          />

          {/* Energy Conservation Chart */}
          <RealtimeTelemetryChart
            title="ENERGY CONSERVATION DYNAMICS"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'ke', label: 'Kinetic Ek (J)', color: '#38bdf8' },
              { key: 'pe', label: 'Potential Ep (J)', color: '#a855f7' },
              { key: 'te', label: 'Total E (J)', color: '#10b981' },
            ]}
          />
        </div>
      }
    />
  );
}
