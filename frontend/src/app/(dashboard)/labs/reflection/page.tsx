'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Reflection3DViewport } from '@/components/labs/Reflection3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Eye } from 'lucide-react';

export default function ReflectionLabPage() {
  const [angleIncidentDeg, setAngleIncidentDeg] = useState<number>(35);
  const [mirrorType, setMirrorType] = useState<'plane' | 'concave' | 'convex'>('plane');
  const [showNormals, setShowNormals] = useState<boolean>(true);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Law of reflection: angle of reflection == angle of incidence
  const angleReflectedDeg = angleIncidentDeg;
  const deviationAngleDeg = 180 - 2 * angleIncidentDeg;

  // Continuous active simulation sweep when isPlaying is active
  React.useEffect(() => {
    if (!isPlaying) return;
    let frameId: number;
    let lastTime = performance.now();
    const anim = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // Oscillate incident angle smoothly between 10 deg and 75 deg
      setAngleIncidentDeg((prev) => {
        const next = prev + dt * 15 * timeScale;
        return next > 75 ? 10 : next;
      });
      frameId = requestAnimationFrame(anim);
    };
    frameId = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, timeScale]);

  // Chart data: Incident vs Reflected Angle (Linear Identity Line)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let i = 0; i <= 85; i += 5) {
      points.push({
        t: i, // X-axis: Incident Angle (deg)
        angleReflected: i,
        deviation: 180 - 2 * i,
      });
    }
    return points;
  }, []);

  return (
    <ExperimentWorkspace
      title="Laws of Reflection & Optical Ray Tracing"
      category="Class 7 / Optics & Light"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setAngleIncidentDeg(35);
        setMirrorType('plane');
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Verify the First and Second Laws of Reflection: 1) The incident ray, the reflected ray, and the normal to the surface all lie in the same plane; 2) The angle of incidence equals the angle of reflection (∠i = ∠r).',
        governingEquations: [
          'Law of reflection: ∠i = ∠r',
          'Glancing angle: θ_glance = 90° - ∠i',
          'Angle of deviation: δ = 180° - 2·∠i',
          'Spherical mirror focus: f = R / 2',
          'Mirror formula: (1 / f) = (1 / v) + (1 / u)',
        ],
        procedureSteps: [
          'Align the precision helium-neon laser diode source onto the mirror striking the central origin point.',
          'Vary the angle of incidence ∠i from 0° (normal incidence) up to 80° glancing incidence.',
          'Verify that the reflected ray angle measured against the normal always precisely equals ∠i.',
          'Inspect the ray deviation angle δ = 180° - 2i on the live telemetry chart.',
        ],
        apparatusList: [
          'High-precision optical bench with 360° circular protractor scale',
          'Collimated semiconductor laser source (532 nm / 650 nm)',
          'First-surface front-aluminized optical plane mirror',
          'Photodiode optical power sensor probe',
        ],
        realWorldApplication:
          'Laser rangefinding LiDAR sensors in autonomous vehicles, periscope optical trains in submarines, solar parabolic concentrators, and laser cavity resonator mirrors.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'front'
                ? [0, 2, 7]
                : cameraPreset === 'top'
                ? [0, 7, 0.1]
                : [0, 3, 6],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <Reflection3DViewport
            angleIncidentDeg={angleIncidentDeg}
            mirrorType={mirrorType}
            showNormals={showNormals}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Mirror Geometry Mode */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              MIRROR OPTICAL GEOMETRY
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {(['plane', 'concave', 'convex'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setMirrorType(type)}
                  className={`p-1.5 rounded border uppercase transition-colors ${
                    mirrorType === type
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Angle of Incidence (∠i)</span>
                <span className="text-blue-600 font-bold">{angleIncidentDeg}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="1"
                value={angleIncidentDeg}
                onChange={(e) => setAngleIncidentDeg(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <button
              onClick={() => setShowNormals(!showNormals)}
              className={`w-full py-1.5 rounded border text-[11px] font-semibold transition-colors ${
                showNormals
                  ? 'bg-cyan-950 text-blue-700 border-cyan-500/50'
                  : 'bg-slate-900/40 text-slate-500 border-slate-800'
              }`}
            >
              {showNormals ? 'NORMAL AXIS VISIBLE' : 'SHOW NORMAL AXIS'}
            </button>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              OPTICAL ANGULAR TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">INCIDENT ANGLE (∠i)</span>
                <span className="text-blue-700 font-bold text-sm">{angleIncidentDeg.toFixed(1)}°</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">REFLECTED ANGLE (∠r)</span>
                <span className="text-purple-600 font-bold text-sm">{angleReflectedDeg.toFixed(1)}°</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">RAY DEVIATION (δ)</span>
                <span className="text-amber-600 font-bold text-sm">{deviationAngleDeg.toFixed(1)}°</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">LAW VERIFICATION</span>
                <span className="text-emerald-400 font-bold text-sm">∠i = ∠r (VERIFIED)</span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="ANGLE OF INCIDENCE vs REFLECTION"
            data={chartData}
            height={130}
            series={[{ key: 'angleReflected', label: 'Reflected Angle (°)', color: '#00f5d4' }]}
            xLabel="Incident Angle (°)"
          />
          <RealtimeTelemetryChart
            title="RAY DEVIATION ANGLE PROFILE"
            data={chartData}
            height={130}
            series={[{ key: 'deviation', label: 'Deviation Angle δ (°)', color: '#a855f7' }]}
            xLabel="Incident Angle (°)"
          />
        </div>
      }
    />
  );
}
