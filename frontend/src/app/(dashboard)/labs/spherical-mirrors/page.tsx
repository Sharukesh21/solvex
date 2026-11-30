'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { SphericalMirrors3DViewport } from '@/components/labs/SphericalMirrors3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Eye } from 'lucide-react';

export default function SphericalMirrorsLabPage() {
  const [mirrorType, setMirrorType] = useState<'concave' | 'convex'>('concave');
  const [focalLengthCm, setFocalLengthCm] = useState<number>(15); // |f| = 15 cm
  const [objectDistanceCm, setObjectDistanceCm] = useState<number>(30); // |u| = 30 cm
  const [objectHeightCm, setObjectHeightCm] = useState<number>(5); // h_o = 5 cm

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');

  // Sign convention calculations:
  // u is negative in front of mirror
  const u = -Math.abs(objectDistanceCm);
  const f = mirrorType === 'concave' ? -Math.abs(focalLengthCm) : Math.abs(focalLengthCm);

  // 1/v = 1/f - 1/u  => v = (u*f)/(u - f)
  const v = (u - f !== 0) ? (u * f) / (u - f) : -99999;
  const magnification = (u !== 0) ? -v / u : 1;
  const imageHeightCm = objectHeightCm * magnification;

  const isVirtual = v > 0;
  const isImageReal = v < 0;
  // Continuous active simulation sweep when isPlaying is active
  React.useEffect(() => {
    if (!isPlaying) return;
    let frameId: number;
    let lastTime = performance.now();
    let direction = 1;
    const anim = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setObjectDistanceCm((prev) => {
        let next = prev + direction * dt * 8 * timeScale;
        if (next > 55) { direction = -1; next = 55; }
        else if (next < 10) { direction = 1; next = 10; }
        return next;
      });
      frameId = requestAnimationFrame(anim);
    };
    frameId = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, timeScale]);

  const isAtInfinity = Math.abs(u - f) < 0.2;

  // Chart data: Image distance v vs Object distance u sweep
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let uMag = 6; uMag <= 60; uMag += 2) {
      const uVal = -uMag;
      if (Math.abs(uVal - f) > 0.5) {
        const vVal = (uVal * f) / (uVal - f);
        points.push({
          t: uMag, // X-axis: Object Distance |u| (cm)
          imageDistance: Number(Math.abs(vVal).toFixed(1)),
          magnificationMag: Number(Math.min(5, Math.abs(vVal / uVal)).toFixed(2)),
        });
      }
    }
    return points;
  }, [f]);

  // Export to PDF
  const handleExportPDF = () => {
    import('@/lib/reports/pdfReportGenerator').then(({ generateScientificLabReportPDF }) => {
      generateScientificLabReportPDF({
        title: 'Spherical Mirrors Ray Optics & Image Formation',
        category: 'Class 10 / Geometric Optics Laboratory',
        objective:
          'Verify the Mirror Formula (1/f = 1/v + 1/u) and magnification m = -v/u for concave and convex spherical mirrors. Identify real inverted images and virtual erect magnified/diminished images across varied object distances.',
        governingEquations: [
          'Mirror Formula: (1 / v) + (1 / u) = (1 / f)',
          'Focal length from radius of curvature: f = R / 2',
          'Linear transverse magnification: m = h_i / h_o = - (v / u)',
        ],
        apparatusList: [
          'Precision optical bench with metric rail millimeter scale',
          'Front-surface spherical mirror holder stand',
          'Illuminated candle / cross-wire optical object pin',
          'Translucent ground-glass image projection screen',
        ],
        parameters: [
          { label: 'Mirror Type', value: mirrorType.toUpperCase() },
          { label: 'Focal Length (|f|)', value: focalLengthCm, unit: 'cm' },
          { label: 'Object Distance (|u|)', value: objectDistanceCm.toFixed(1), unit: 'cm' },
          { label: 'Object Height (h_o)', value: objectHeightCm.toFixed(1), unit: 'cm' },
        ],
        measurements: [
          { label: 'Image Distance (v)', value: isAtInfinity ? 'INFINITY' : v.toFixed(2), unit: 'cm' },
          { label: 'Magnification (m)', value: magnification.toFixed(2) },
          { label: 'Image Height (h_i)', value: isAtInfinity ? 'INFINITY' : imageHeightCm.toFixed(2), unit: 'cm' },
          { label: 'Image Nature', value: isVirtual ? 'VIRTUAL & ERECT' : 'REAL & INVERTED' },
        ],
        percentError: 0.1,
      });
    });
  };

  return (
    <ExperimentWorkspace
      title="Spherical Mirrors & Focal Image Formation"
      category="Class 10 / Geometric Optics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setMirrorType('concave');
        setFocalLengthCm(15);
        setObjectDistanceCm(30);
        setObjectHeightCm(5);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      onExportReport={handleExportPDF}
      theoryContent={{
        objective:
          'Quantify image formation using the Mirror Equation: 1/f = 1/v + 1/u. Observe real inverted images vs virtual erect images across all 6 classical cases for concave mirrors and divergent virtual demagnification for convex mirrors.',
        governingEquations: [
          'Mirror Equation: 1/v + 1/u = 1/f',
          'Focal length: f = R / 2  (Sign: -ve for concave, +ve for convex)',
          'Magnification: m = h_image / h_object = - (v / u)',
          'Object position case u = 2f (Center of curvature C): Image at C with m = -1',
        ],
        procedureSteps: [
          'Select Concave or Convex mirror mode.',
          'Directly click and drag the candle object on the 3D rail, or use the Object Distance slider.',
          'Observe the two primary ray traces (parallel ray through F, and ray to pole reflecting symmetrically).',
          'Identify the transition point at u = f where image distance diverges toward infinity.',
        ],
        apparatusList: [
          'Optical bench bench gantry with calibrated metric centimeter rail',
          'High-reflectivity concave and convex glass spherical mirrors',
          'Illuminated target object source',
          'Movable target image screen carrier',
        ],
        realWorldApplication:
          'Automotive passenger side rear-view convex mirrors (wide field of view), dental inspection mirrors (magnified virtual image), and solar parabolic thermal reflectors.',
      }}
      viewport3D={
        <Canvas
          shadows
          camera={{
            position:
              cameraPreset === 'top'
                ? [0, 8, 0.1]
                : cameraPreset === 'front'
                ? [0, 1, 9]
                : [-4, 3, 7],
            fov: 50,
            near: 0.1,
            far: 100,
          }}
          className="w-full h-full"
        >
          <SphericalMirrors3DViewport
            mirrorType={mirrorType}
            focalLengthCm={focalLengthCm}
            objectDistanceCm={objectDistanceCm}
            objectHeightCm={objectHeightCm}
            cameraPreset={cameraPreset}
            onObjectDistanceChange={setObjectDistanceCm}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-4 text-xs font-mono">
          {/* Mirror Geometry Mode */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-1.5">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase block">
              SPHERICAL MIRROR TYPE
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <button
                onClick={() => setMirrorType('concave')}
                className={`p-2 rounded border transition-colors ${
                  mirrorType === 'concave'
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                CONCAVE (CONVERGING)
              </button>
              <button
                onClick={() => setMirrorType('convex')}
                className={`p-2 rounded border transition-colors ${
                  mirrorType === 'convex'
                    ? 'bg-cyan-950 text-blue-700 border-cyan-500/60 font-bold'
                    : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-200'
                }`}
              >
                CONVEX (DIVERGING)
              </button>
            </div>
          </div>

          {/* Sliders */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-3">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Object Distance (|u|)</span>
                <span className="text-blue-600 font-bold">{objectDistanceCm.toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min="5"
                max="60"
                step="0.5"
                value={objectDistanceCm}
                onChange={(e) => setObjectDistanceCm(parseFloat(e.target.value))}
                className="w-full accent-blue-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 block mt-0.5">
                💡 Tip: You can also click & drag the candle object directly in 3D!
              </span>
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Focal Length (|f|)</span>
                <span className="text-purple-600 font-bold">{focalLengthCm} cm</span>
              </div>
              <input
                type="range"
                min="10"
                max="25"
                step="1"
                value={focalLengthCm}
                onChange={(e) => setFocalLengthCm(parseInt(e.target.value))}
                className="w-full accent-purple-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span className="text-[11px]">Object Height (h_o)</span>
                <span className="text-amber-600 font-bold">{objectHeightCm} cm</span>
              </div>
              <input
                type="range"
                min="2"
                max="10"
                step="0.5"
                value={objectHeightCm}
                onChange={(e) => setObjectHeightCm(parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-200 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Readout Panels */}
          <div className="bg-[rgba(248,250,252,0.9)] border border-blue-200 p-3 rounded-lg space-y-2">
            <span className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              IMAGE TELEMETRY SENSORS
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">IMAGE POSITION (v)</span>
                <span className="text-blue-700 font-bold text-sm">
                  {isAtInfinity ? 'INFINITY' : `${v.toFixed(1)} cm`}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">MAGNIFICATION (m)</span>
                <span className="text-purple-600 font-bold text-sm">
                  {magnification.toFixed(2)}x
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">IMAGE HEIGHT</span>
                <span className="text-amber-600 font-bold text-sm">
                  {isAtInfinity ? 'INFINITY' : `${imageHeightCm.toFixed(1)} cm`}
                </span>
              </div>
              <div className="bg-[rgba(240,244,255,0.9)] p-2 rounded border border-slate-200">
                <span className="text-slate-500 text-[9px] block">IMAGE NATURE</span>
                <span
                  className={`font-bold text-sm ${
                    isVirtual ? 'text-purple-600' : 'text-emerald-400'
                  }`}
                >
                  {isVirtual ? 'VIRTUAL & ERECT' : 'REAL & INVERTED'}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      telemetryPanel={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          <RealtimeTelemetryChart
            title="IMAGE DISTANCE vs OBJECT DISTANCE v(|u|)"
            data={chartData}
            height={130}
            series={[{ key: 'imageDistance', label: 'Image Distance |v| (cm)', color: '#00f5d4' }]}
            xLabel="Object Distance |u| (cm)"
          />
          <RealtimeTelemetryChart
            title="OPTICAL MAGNIFICATION PROFILE |m|(|u|)"
            data={chartData}
            height={130}
            series={[{ key: 'magnificationMag', label: 'Magnification |m|', color: '#a855f7' }]}
            xLabel="Object Distance |u| (cm)"
          />
        </div>
      }
    />
  );
}
