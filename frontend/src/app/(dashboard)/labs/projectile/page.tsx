'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Projectile3DViewport } from '@/components/labs/Projectile3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import {
  computeTrajectoryRK4,
  theoreticalVacuumMetrics,
  ProjectileParams,
  ProjectilePoint,
} from '@/lib/physics/projectileEngine';
import { Target, Activity, Wind, Plus, Download } from 'lucide-react';

export default function CalibratedProjectileLabPage() {
  // Parameters
  const [v0, setV0] = useState<number>(30); // m/s
  const [angleDeg, setAngleDeg] = useState<number>(45); // degrees
  const [y0, setY0] = useState<number>(0); // launch height m
  const [mass, setMass] = useState<number>(2.0); // kg
  const [dragCd, setDragCd] = useState<number>(0.47); // sphere aerodynamic drag
  const [airDensity, setAirDensity] = useState<number>(1.225); // kg/m3
  const [windX, setWindX] = useState<number>(0); // m/s
  const [gravity, setGravity] = useState<number>(9.81);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Trajectory computation using RK4
  const trajectoryPoints: ProjectilePoint[] = useMemo(() => {
    const params: ProjectileParams = {
      v0,
      angleDeg,
      y0,
      mass,
      dragCoefficient: dragCd,
      crossSectionArea: Math.PI * 0.1 * 0.1, // radius 0.1m
      airDensity,
      gravity,
      windX,
    };
    return computeTrajectoryRK4(params, 0.02, 60);
  }, [v0, angleDeg, y0, mass, dragCd, airDensity, gravity, windX]);

  // Current animation point index
  const [currIndex, setCurrIndex] = useState<number>(0);

  const currentPoint: ProjectilePoint = useMemo(() => {
    if (trajectoryPoints.length === 0) {
      return {
        x: 0,
        y: y0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: -gravity,
        t: 0,
        speed: 0,
        kineticEnergy: 0,
        potentialEnergy: 0,
        totalEnergy: 0,
      };
    }
    return trajectoryPoints[Math.min(currIndex, trajectoryPoints.length - 1)];
  }, [trajectoryPoints, currIndex, y0, gravity]);

  // Handle animation loop
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // advance index according to dt and timeScale
      // trajectoryPoints computed with step 0.02s
      const stepsToAdvance = Math.max(1, Math.round((dt * timeScale) / 0.02));

      setCurrIndex((prev) => {
        const next = prev + stepsToAdvance;
        if (next >= trajectoryPoints.length) {
          setIsPlaying(false);
          return trajectoryPoints.length - 1;
        }
        return next;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, trajectoryPoints, timeScale]);

  const handleReset = () => {
    setIsPlaying(false);
    setCurrIndex(0);
  };

  // Convert trajectory to telemetry chart format
  const telemetryData: DataPoint[] = useMemo(() => {
    const activePoints = trajectoryPoints.slice(0, currIndex + 1);
    // sample max 80 points for charting performance
    const step = Math.max(1, Math.floor(activePoints.length / 80));
    return activePoints
      .filter((_, idx) => idx % step === 0 || idx === activePoints.length - 1)
      .map((p) => ({
        t: Number(p.t.toFixed(2)),
        speed: Number(p.speed.toFixed(1)),
        height: Number(p.y.toFixed(1)),
        ke: Number(p.kineticEnergy.toFixed(1)),
        pe: Number(p.potentialEnergy.toFixed(1)),
        totalE: Number(p.totalEnergy.toFixed(1)),
      }));
  }, [trajectoryPoints, currIndex]);

  // Vacuum comparison metrics
  const vacuumMetrics = useMemo(() => {
    return theoreticalVacuumMetrics(v0, angleDeg, y0, gravity);
  }, [v0, angleDeg, y0, gravity]);

  const actualRange = trajectoryPoints[trajectoryPoints.length - 1]?.x || 0;
  const actualFlightTime = trajectoryPoints[trajectoryPoints.length - 1]?.t || 0;
  const actualMaxHeight = Math.max(...trajectoryPoints.map((p) => p.y));

  return (
    <ExperimentWorkspace
      title="Aerodynamic Projectile Trajectory Lab"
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
          'Model 2D projectile kinematics with quadratic aerodynamic drag and crosswinds. Compare actual trajectories against the ideal parabolic vacuum model using Runge-Kutta 4th order numerical integration.',
        governingEquations: [
          'Drag Force: F_d = ½ ρ C_d A |v_rel|²',
          'Horizontal: m (dv_x/dt) = - F_d · ((v_x - w_x) / |v_rel|)',
          'Vertical: m (dv_y/dt) = - m g - F_d · (v_y / |v_rel|)',
          'Ideal Vacuum Range: R_ideal = (v₀² sin 2θ) / g',
        ],
        procedureSteps: [
          'Set launch speed v₀, elevation angle θ, and launch platform height y₀.',
          'Toggle between vacuum (C_d = 0) and atmospheric drag (C_d = 0.47) to inspect terminal velocity effects.',
          'Start simulation (SIMULATE) to trace the flight path with dynamic velocity and acceleration vectors.',
          'Compare the peak apex height and horizontal impact range with theoretical vacuum predictions.',
        ],
        apparatusList: [
          'Pneumatic high-velocity ballistics launcher',
          'Laser range finder & acoustic impact sensor',
          'Anemometer wind tunnel generator',
          'High-speed optical camera tracking rig',
        ],
        realWorldApplication:
          'Long-range artillery trajectory correction, sports ball aerodynamics (golf, soccer curve balls), and space launch vehicle atmospheric ascent profiles.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [10, 20, 0.1]
                : cameraPreset === 'front'
                ? [10, 5, 20]
                : [12, 8, 16],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Projectile3DViewport
            currentPoint={currentPoint}
            trajectoryPoints={trajectoryPoints.slice(0, currIndex + 1)}
            showVectors={showVectors}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Atmospheric Drag Regime Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block mb-2">
              AERODYNAMIC DRAG REGIME
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <button
                onClick={() => setDragCd(0)}
                className={`p-2 rounded border transition-colors ${
                  dragCd === 0
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                VACUUM (C_d = 0)
              </button>
              <button
                onClick={() => setDragCd(0.47)}
                className={`p-2 rounded border transition-colors ${
                  dragCd > 0
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                ATMOSPHERE (C_d = 0.47)
              </button>
            </div>
          </div>

          {/* Launch Parameters */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Muzzle Velocity (v₀)</span>
                <span className="text-blue-600 font-bold">{v0} m/s</span>
              </div>
              <input
                type="range"
                min="5"
                max="80"
                step="1"
                value={v0}
                onChange={(e) => {
                  setV0(parseInt(e.target.value));
                  handleReset();
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Launch Angle (θ)</span>
                <span className="text-blue-600 font-bold">{angleDeg}°</span>
              </div>
              <input
                type="range"
                min="5"
                max="85"
                step="1"
                value={angleDeg}
                onChange={(e) => {
                  setAngleDeg(parseInt(e.target.value));
                  handleReset();
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Launch Elevation (y₀)</span>
                <span className="text-blue-600 font-bold">{y0} m</span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                step="1"
                value={y0}
                onChange={(e) => {
                  setY0(parseInt(e.target.value));
                  handleReset();
                }}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Crosswind Vector (w_x)</span>
                <span className="text-purple-600 font-bold">{windX} m/s</span>
              </div>
              <input
                type="range"
                min="-15"
                max="15"
                step="1"
                value={windX}
                onChange={(e) => {
                  setWindX(parseInt(e.target.value));
                  handleReset();
                }}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Telemetry Readouts vs Ideal Vacuum */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              TRAJECTORY TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">FLIGHT RANGE (X)</span>
                <span className="text-blue-700 font-bold text-sm">
                  {actualRange.toFixed(1)} m
                </span>
                <span className="text-[8px] text-slate-500 block">
                  Vacuum: {vacuumMetrics.maxRange.toFixed(1)} m
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">APEX HEIGHT (Y)</span>
                <span className="text-blue-700 font-bold text-sm">
                  {actualMaxHeight.toFixed(1)} m
                </span>
                <span className="text-[8px] text-slate-500 block">
                  Vacuum: {vacuumMetrics.apexHeight.toFixed(1)} m
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">FLIGHT TIME (T)</span>
                <span className="text-emerald-600 font-bold text-sm">
                  {actualFlightTime.toFixed(2)} s
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">CURRENT SPEED</span>
                <span className="text-emerald-600 font-bold text-sm">
                  {currentPoint.speed.toFixed(1)} m/s
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="ALTITUDE & SPEED PROFILE"
            data={telemetryData}
            height={130}
            series={[
              { key: 'height', label: 'Altitude (m)', color: '#38bdf8' },
              { key: 'speed', label: 'Speed (m/s)', color: '#00f5d4' },
            ]}
          />
          <RealtimeTelemetryChart
            title="AERODYNAMIC ENERGY DISSIPATION"
            data={telemetryData}
            height={130}
            series={[
              { key: 'ke', label: 'Kinetic Ek (J)', color: '#38bdf8' },
              { key: 'pe', label: 'Potential Ep (J)', color: '#a855f7' },
              { key: 'totalE', label: 'Total E (J)', color: '#10b981' },
            ]}
          />
        </div>
      }
    />
  );
}
