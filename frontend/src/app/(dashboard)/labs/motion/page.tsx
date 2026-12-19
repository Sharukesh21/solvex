'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Motion3DViewport } from '@/components/labs/Motion3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { verletStep } from '@/lib/physics/integrators';
import { Gauge, Sliders, Activity, Plus } from 'lucide-react';

export default function MotionLabPage() {
  // Parameters
  const [initialVel, setInitialVel] = useState<number>(2.0); // m/s
  const [thrustAccel, setThrustAccel] = useState<number>(1.5); // m/s^2
  const [mass, setMass] = useState<number>(1.0); // kg
  const [frictionMu, setFrictionMu] = useState<number>(0.05); // friction coefficient
  const [inclineAngleDeg, setInclineAngleDeg] = useState<number>(0); // degrees
  const [gravity, setGravity] = useState<number>(9.81);
  const trackLength = 14.0; // meters

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Dynamic simulation state
  const [currentX, setCurrentX] = useState<number>(0);
  const [currentV, setCurrentV] = useState<number>(2.0);
  const [currentA, setCurrentA] = useState<number>(1.5);
  const [simTime, setSimTime] = useState<number>(0);

  // Telemetry buffer
  const [telemetryHistory, setTelemetryHistory] = useState<DataPoint[]>([]);

  // Simulation physics ref
  const stateRef = useRef({
    x: 0,
    v: 2.0,
    t: 0,
  });

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    stateRef.current = { x: 0, v: initialVel, t: 0 };
    setCurrentX(0);
    setCurrentV(initialVel);
    setCurrentA(thrustAccel);
    setSimTime(0);
    setTelemetryHistory([]);
  }, [initialVel, thrustAccel]);

  useEffect(() => {
    const id = requestAnimationFrame(() => handleReset());
    return () => cancelAnimationFrame(id);
  }, [initialVel, thrustAccel, inclineAngleDeg, frictionMu, gravity, handleReset]);

  // Verlet simulation loop (60 FPS)
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      const deltaSec = Math.min(0.05, (timestamp - lastTimestamp) / 1000) * timeScale;
      lastTimestamp = timestamp;

      const inclineRad = (inclineAngleDeg * Math.PI) / 180;
      // Gravity along incline: g * sin(theta)
      const gAlong = gravity * Math.sin(inclineRad);
      // Normal force: g * cos(theta)
      const fNormal = gravity * Math.cos(inclineRad);

      const accelFn = (_x: number, v: number) => {
        // Friction opposes motion
        const frictionAcc = v > 0.001 ? -frictionMu * fNormal : v < -0.001 ? frictionMu * fNormal : 0;
        return thrustAccel - gAlong + frictionAcc;
      };

      // 4 sub-steps per frame
      const subSteps = 4;
      const subDt = deltaSec / subSteps;
      let { x, v, t } = stateRef.current;
      let lastA = 0;

      for (let s = 0; s < subSteps; s++) {
        const step = verletStep(x, v, subDt, accelFn);
        x = step.x;
        v = step.v;
        lastA = step.a;
        t += subDt;

        // Stop at track boundaries
        if (x >= trackLength || x < 0) {
          x = Math.max(0, Math.min(trackLength, x));
          v = 0;
          setIsPlaying(false);
          break;
        }
      }

      stateRef.current = { x, v, t };
      setCurrentX(x);
      setCurrentV(v);
      setCurrentA(lastA);
      setSimTime(t);

      // Telemetry chart sample
      setTelemetryHistory((prev) => {
        const newPt: DataPoint = {
          t: Number(t.toFixed(2)),
          position: Number(x.toFixed(2)),
          velocity: Number(v.toFixed(2)),
          kineticEnergy: Number((0.5 * mass * v * v).toFixed(2)),
          momentum: Number((mass * v).toFixed(2)),
        };
        const next = [...prev, newPt];
        return next.length > 120 ? next.slice(-120) : next;
      });

      if (x < trackLength && x > 0) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, thrustAccel, inclineAngleDeg, frictionMu, gravity, mass, timeScale, trackLength]);

  return (
    <ExperimentWorkspace
      title="Linear Kinematics & Air Track Dynamics"
      category="Mechanics & Ballistics"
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
          'Investigate 1D uniformly accelerated motion along an air track. Verify kinematic equations s = ut + ½at² and v² = u² + 2as, while accounting for track incline angles and kinetic friction.',
        governingEquations: [
          'First kinematic equation: v = u + a·t',
          'Second kinematic equation: s = u·t + ½·a·t²',
          'Third kinematic equation: v² = u² + 2·a·s',
          'Incline plane acceleration: a = a_applied - g·sin(θ) - μ_k·g·cos(θ)',
          'Momentum: p = m · v',
          'Kinetic energy: E_k = ½ · m · v²',
        ],
        procedureSteps: [
          'Set initial velocity u and thrust acceleration a using the sliders.',
          'Start simulation (SIMULATE) and observe the glider passing through the optical photogates.',
          'Introduce a track incline (θ > 0) to simulate gravitational deceleration ramps.',
          'Verify that kinetic energy scales quadratically with velocity (Ek ∝ v²).',
        ],
        apparatusList: [
          'Linear precision extruded aluminum air track (14m)',
          'Dual infrared photogate timing gates',
          'Air cushion blower reducing friction to μ < 0.01',
          'Precision digital millisecond timer',
        ],
        realWorldApplication:
          'Hyperloop vacuum train acceleration, aircraft carrier electromagnetic catapult launch systems, and vehicular braking distance safety standards.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 16, 0.1]
                : cameraPreset === 'front'
                ? [0, 2, 14]
                : [6, 6, 10],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Motion3DViewport
            positionX={currentX}
            velocity={currentV}
            acceleration={currentA}
            trackLength={trackLength}
            inclineAngleDeg={inclineAngleDeg}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Gravitational Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block mb-2">
              GRAVITATIONAL PRESET
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: 'Earth', val: 9.81 },
                { name: 'Moon', val: 1.62 },
                { name: 'Mars', val: 3.72 },
              ].map((p) => (
                <button
                  key={p.name}
                  onClick={() => setGravity(p.val)}
                  className={`p-1.5 rounded border transition-colors ${
                    gravity === p.val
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
                <span className="text-[11px]">Initial Velocity (u)</span>
                <span className="text-blue-600 font-bold">{initialVel.toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="0.5"
                value={initialVel}
                onChange={(e) => setInitialVel(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Thrust Accel (a)</span>
                <span className="text-blue-600 font-bold">{thrustAccel.toFixed(1)} m/s²</span>
              </div>
              <input
                type="range"
                min="-5"
                max="5"
                step="0.5"
                value={thrustAccel}
                onChange={(e) => setThrustAccel(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Incline Angle (θ)</span>
                <span className="text-amber-600 font-bold">{inclineAngleDeg}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="1"
                value={inclineAngleDeg}
                onChange={(e) => setInclineAngleDeg(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Friction Coeff (μ_k)</span>
                <span className="text-purple-600 font-bold">{frictionMu.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.2"
                step="0.01"
                value={frictionMu}
                onChange={(e) => setFrictionMu(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Sensor Readouts */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              OPTICAL TRACK TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">POSITION (X)</span>
                <span className="text-blue-700 font-bold text-sm">{currentX.toFixed(2)} m</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">VELOCITY (V)</span>
                <span className="text-blue-700 font-bold text-sm">{currentV.toFixed(2)} m/s</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">ACCELERATION (A)</span>
                <span className="text-amber-600 font-bold text-sm">{currentA.toFixed(2)} m/s²</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">KINETIC ENERGY</span>
                <span className="text-emerald-600 font-bold text-sm">
                  {(0.5 * mass * currentV * currentV).toFixed(2)} J
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="POSITION & VELOCITY TRAJECTORY"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'position', label: 'Position (m)', color: '#38bdf8' },
              { key: 'velocity', label: 'Velocity (m/s)', color: '#00f5d4' },
            ]}
          />
          <RealtimeTelemetryChart
            title="MOMENTUM & KINETIC ENERGY STREAM"
            data={telemetryHistory}
            height={130}
            series={[
              { key: 'kineticEnergy', label: 'Kinetic Ek (J)', color: '#a855f7' },
              { key: 'momentum', label: 'Momentum p (kg·m/s)', color: '#f59e0b' },
            ]}
          />
        </div>
      }
    />
  );
}
