'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Refraction3DViewport } from '@/components/labs/Refraction3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { snellRefraction } from '@/lib/physics';
import { Gauge, Sliders, Eye } from 'lucide-react';

export default function RefractionLabPage() {
  const [angleIncidentDeg, setAngleIncidentDeg] = useState<number>(40);
  const [n1, setN1] = useState<number>(1.0); // Air
  const [n2, setN2] = useState<number>(1.52); // Crown Glass

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Snell's Law computation
  const angleRefractedDeg = useMemo(() => {
    return snellRefraction(angleIncidentDeg, n1, n2);
  }, [angleIncidentDeg, n1, n2]);

  // Critical Angle for Total Internal Reflection (when n1 > n2)
  const criticalAngleDeg = useMemo(() => {
    if (n1 <= n2) return null;
    return (Math.asin(n2 / n1) * 180) / Math.PI;
  }, [n1, n2]);

  // Chart data: Snell Curve sin(i) vs sin(r)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let deg = 0; deg <= 85; deg += 5) {
      const refr = snellRefraction(deg, n1, n2);
      if (refr !== null) {
        points.push({
          t: deg, // X-axis: Incident Angle (deg)
          angleRefracted: Number(refr.toFixed(2)),
          sinRatio: Number((Math.sin((deg * Math.PI) / 180) / Math.sin((refr * Math.PI) / 180 || 1)).toFixed(2)),
        });
      }
    }
    return points;
  }, [n1, n2]);

  // Continuous active simulation sweep when isPlaying is active
  React.useEffect(() => {
    if (!isPlaying) return;
    let frameId: number;
    let lastTime = performance.now();
    const anim = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setAngleIncidentDeg((prev) => {
        const next = prev + dt * 10 * timeScale;
        return next > 80 ? 5 : next;
      });
      frameId = requestAnimationFrame(anim);
    };
    frameId = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, timeScale]);

  const isTIR = angleRefractedDeg === null;

  return (
    <ExperimentWorkspace
      title="Snell’s Law & Total Internal Reflection"
      category="Class 10 / Geometric Optics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setAngleIncidentDeg(40);
        setN1(1.0);
        setN2(1.52);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Verify Snell’s Law of Refraction: n₁·sin(θ₁) = n₂·sin(θ₂). Investigate optical density, wave speed reduction in refractive media, and total internal reflection (TIR) when propagating from denser to rarer media.',
        governingEquations: [
          'Snell’s Law: n₁ · sin(θ₁) = n₂ · sin(θ₂)',
          'Refractive index: n = c / v_medium',
          'Critical angle for TIR: sin(θ_c) = n₂ / n₁ (for n₁ > n₂)',
          'Lateral shift through slab: d = t · sin(i - r) / cos(r)',
        ],
        procedureSteps: [
          'Set Medium 1 as Air (n = 1.0) and Medium 2 as Crown Glass (n = 1.52) or Water (n = 1.33).',
          'Vary the angle of incidence θ₁ and observe how light bends toward the normal in denser media.',
          'Invert the media (set n₁ = 1.52 and n₂ = 1.0) to observe light bending away from the normal.',
          'Increase θ₁ past the critical angle θ_c ≈ 41.1° to witness Total Internal Reflection (TIR).',
        ],
        apparatusList: [
          'Precision optical spectrometer turntable',
          'Semicircular acrylic and crown-glass refractive blocks',
          'Collimated laser diode source (λ = 532 nm green)',
          'Photodiode array receiver with angular encoder',
        ],
        realWorldApplication:
          'Fiber-optic telecommunications (TIR light piping), endoscopic medical imaging, eyeglass prescription lenses, and atmospheric mirage phenomena.',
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
          <Refraction3DViewport
            angleIncidentDeg={angleIncidentDeg}
            n1={n1}
            n2={n2}
            refractedAngleDeg={angleRefractedDeg}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Media Presets */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              MEDIUM 2 REFRACTIVE MATERIAL (n₂)
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                { name: 'Water (1.33)', n: 1.33 },
                { name: 'Crown Glass (1.52)', n: 1.52 },
                { name: 'Flint Glass (1.66)', n: 1.66 },
                { name: 'Diamond (2.42)', n: 2.42 },
              ].map((mat) => (
                <button
                  key={mat.name}
                  onClick={() => setN2(mat.n)}
                  className={`p-1.5 rounded border transition-colors ${
                    n2 === mat.n
                      ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                      : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {mat.name}
                </button>
              ))}
            </div>
          </div>

          {/* TIR Invert Media Button */}
          <button
            onClick={() => {
              const temp = n1;
              setN1(n2);
              setN2(temp);
            }}
            className="w-full py-2 rounded bg-purple-950/40 border border-purple-800/50 text-purple-600 font-semibold hover:bg-purple-900/40 transition-colors"
          >
            INVERT MEDIA (TEST TOTAL INTERNAL REFLECTION)
          </button>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Angle of Incidence (θ₁)</span>
                <span className="text-blue-600 font-bold">{angleIncidentDeg}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="85"
                step="1"
                value={angleIncidentDeg}
                onChange={(e) => setAngleIncidentDeg(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              {criticalAngleDeg && (
                <span className="text-[9px] text-amber-600 block mt-0.5">
                  Critical Angle θ_c = {criticalAngleDeg.toFixed(1)}°
                </span>
              )}
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              REFRACTIVE ANGLE TELEMETRY
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">INCIDENT ANGLE θ₁</span>
                <span className="text-blue-700 font-bold text-sm">{angleIncidentDeg.toFixed(1)}°</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">REFRACTED ANGLE θ₂</span>
                <span
                  className={`font-bold text-sm ${
                    isTIR ? 'text-rose-400' : 'text-purple-600'
                  }`}
                >
                  {isTIR ? 'TOTAL REFLECTION' : `${angleRefractedDeg?.toFixed(1)}°`}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">RELATIVE INDEX n₂/n₁</span>
                <span className="text-slate-700 font-bold text-sm">{(n2 / n1).toFixed(3)}</span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">OPTICAL REGIME</span>
                <span
                  className={`font-bold text-sm ${
                    isTIR ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {isTIR ? 'TOTAL INTERNAL' : 'REFRACTION'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="SNELL'S LAW ANGLE PROFILE θ₂(θ₁)"
            data={chartData}
            height={130}
            series={[{ key: 'angleRefracted', label: 'Refracted Angle θ₂ (°)', color: '#00f5d4' }]}
            xLabel="Incident Angle θ₁ (°)"
          />
          <RealtimeTelemetryChart
            title="INDEX RATIO sin(θ₁) / sin(θ₂)"
            data={chartData}
            height={130}
            series={[{ key: 'sinRatio', label: 'Refractive Ratio n', color: '#a855f7' }]}
            xLabel="Incident Angle θ₁ (°)"
          />
        </div>
      }
    />
  );
}
