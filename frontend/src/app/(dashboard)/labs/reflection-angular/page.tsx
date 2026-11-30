'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Reflection3DViewport } from '@/components/labs/Reflection3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Sliders, Eye, Plus } from 'lucide-react';

export default function AngularReflectionLabPage() {
  const [incidentAngleDeg, setIncidentAngleDeg] = useState<number>(35.0);
  const [mirrorRotationDeg, setMirrorRotationDeg] = useState<number>(0.0);
  const [beamWavelengthNm, setBeamWavelengthNm] = useState<number>(632.8); // He-Ne Red Laser
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  const [observations, setObservations] = useState<Array<{
    id: number;
    incidentAngle: number;
    glancingAngle: number;
    reflectedAngle: number;
    beamDeviation: number;
  }>>([]);

  // Physical reflection laws:
  // theta_r = theta_i
  // theta_glancing = 90 - theta_i
  // Beam deviation delta = 180 - 2 * theta_i
  // Mirror rotation by alpha causes reflected ray to rotate by 2*alpha
  const glancingAngleDeg = 90.0 - incidentAngleDeg;
  const reflectedAngleDeg = incidentAngleDeg;
  const beamDeviationDeg = 180.0 - 2.0 * incidentAngleDeg;
  const rotatedDeviationDeg = beamDeviationDeg + 2.0 * mirrorRotationDeg;

  // Continuous active simulation sweep when isPlaying is active
  React.useEffect(() => {
    if (!isPlaying) return;
    let frameId: number;
    let lastTime = performance.now();
    const anim = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setIncidentAngleDeg((prev) => {
        const next = prev + dt * 12 * timeScale;
        return next > 75 ? 10 : next;
      });
      frameId = requestAnimationFrame(anim);
    };
    frameId = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, timeScale]);

  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let angle = 0; angle <= 85; angle += 5) {
      points.push({
        t: angle,
        incident: angle,
        reflected: angle,
        glancing: 90 - angle,
        deviation: 180 - 2 * angle,
      });
    }
    return points;
  }, []);

  return (
    <ExperimentWorkspace
      title="Laws of Reflection & Mirror Optics"
      category="Class 7 / Optics & Geometric Reflection"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setIncidentAngleDeg(35.0);
        setMirrorRotationDeg(0.0);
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
          'Validate the Laws of Reflection on front-silvered plane mirrors. Prove that the angle of incidence equals the angle of reflection (∠i = ∠r), examine complementary glancing angles, and verify that rotating a mirror by angle α deflects the reflected ray by 2α.',
        governingEquations: [
          'Law of Reflection: ∠i = ∠r (angles measured from surface normal)',
          'Glancing Angle: θ_glancing = 90° - ∠i',
          'Angular Beam Deviation: δ = 180° - 2·∠i',
          'Mirror Rotation Principle: Δθ_reflected = 2·Δα_mirror',
        ],
        procedureSteps: [
          'Direct the laser beam toward the central axis of the rotating mirror stage.',
          'Vary the angle of incidence from 0° to 80° using the angular slider.',
          'Verify that the reflected ray angle measured against the normal line matches ∠i exactly.',
          'Rotate the mirror plate by angle α and observe that the beam deviates by twice that angle (2α).',
          'Log observation trials to record beam angles and export your practical record.',
        ],
        apparatusList: [
          'Front-silvered optical flat plane mirror on a 360° graduated protractor turntable',
          'Semiconductor diode laser source (λ = 632.8 nm)',
          'High-contrast millimeter-graduated cylindrical screen',
        ],
        realWorldApplication:
          'Laser galvanometer beam scanning in LiDAR sensors, sextant marine navigation, and periscope optical alignment.',
      }}
      viewport3D={
        <Canvas shadows camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }} className="w-full h-full">
          <Reflection3DViewport
            angleIncidentDeg={incidentAngleDeg}
            mirrorType="plane"
            showNormals={true}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                ANGLE OF INCIDENCE (∠i)
              </span>
              <span className="font-bold text-amber-600">{incidentAngleDeg.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min="0"
              max="80"
              step="0.5"
              value={incidentAngleDeg}
              onChange={(e) => setIncidentAngleDeg(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase">
                STAGE ROTATION (α)
              </span>
              <span className="font-bold text-blue-700">{mirrorRotationDeg.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              step="0.5"
              value={mirrorRotationDeg}
              onChange={(e) => setMirrorRotationDeg(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <button
            onClick={() => {
              setObservations((prev) => [
                ...prev,
                {
                  id: prev.length + 1,
                  incidentAngle: incidentAngleDeg,
                  glancingAngle: glancingAngleDeg,
                  reflectedAngle: reflectedAngleDeg,
                  beamDeviation: rotatedDeviationDeg,
                },
              ]);
            }}
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Record Observation
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Incident Angle (∠i)</span>
              <span className="text-base font-bold text-blue-700">{incidentAngleDeg.toFixed(1)}°</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Reflected Angle (∠r)</span>
              <span className="text-base font-bold text-emerald-400">{reflectedAngleDeg.toFixed(1)}°</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Glancing Angle (θ)</span>
              <span className="text-base font-bold text-amber-600">{glancingAngleDeg.toFixed(1)}°</span>
            </div>
            <div className="p-3 bg-[rgba(248,250,252,0.9)] rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-500 block">Total Deviation (δ)</span>
              <span className="text-base font-bold text-rose-300">{rotatedDeviationDeg.toFixed(1)}°</span>
            </div>
          </div>

          <div className="h-44 w-full bg-[rgba(248,250,252,0.9)] p-2 rounded-xl border border-white/5">
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'reflected', label: 'Reflected (∠r)', color: '#10b981' },
                { key: 'deviation', label: 'Deviation (δ)', color: '#f43f5e' },
              ]}
              xLabel="Sample Range"
              title="Degrees (°) Telemetry"
            />
          </div>

          {observations.length > 0 && (
            <div className="p-2.5 bg-black/40 rounded-xl border border-white/5 max-h-36 overflow-y-auto">
              <div className="grid grid-cols-4 text-slate-500 font-bold border-b border-white/10 pb-1">
                <span>∠i</span>
                <span>∠r</span>
                <span>Glancing</span>
                <span>δ</span>
              </div>
              {observations.map((o) => (
                <div key={o.id} className="grid grid-cols-4 text-blue-700 py-0.5">
                  <span>{o.incidentAngle}°</span>
                  <span>{o.reflectedAngle}°</span>
                  <span>{o.glancingAngle}°</span>
                  <span className="text-amber-600">{o.beamDeviation.toFixed(1)}°</span>
                </div>
              ))}
            </div>
          )}
        </div>
      }
    />
  );
}
