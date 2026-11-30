'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Solenoid3DViewport } from '@/components/labs/Solenoid3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, Download, Zap, Magnet, Compass, Activity } from 'lucide-react';

interface SolenoidRecord {
  turnsN: number;
  currentI: number;
  lengthL: number;
  radiusR: number;
  probeZ: number;
  axialB_mT: number;
  idealCenterB_mT: number;
  idealEndB_mT: number;
}

export default function SolenoidBiotSavartLabPage() {
  const [turnsN, setTurnsN] = useState<number>(500); // Total number of turns N
  const [solenoidLengthM, setSolenoidLengthM] = useState<number>(0.25); // Solenoid length L in meters (25 cm)
  const [solenoidRadiusM, setSolenoidRadiusM] = useState<number>(0.03); // Solenoid radius R in meters (3 cm)
  const [currentI, setCurrentI] = useState<number>(2.5); // Current I in Amperes
  const [probePositionZ, setProbePositionZ] = useState<number>(0.0); // Axial probe position z from center (-0.25 to +0.25 m)
  const [corePermeabilityMuR, setCorePermeabilityMuR] = useState<number>(1.0); // 1 for Air, ~500 for Soft Iron

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');
  const [observations, setObservations] = useState<SolenoidRecord[]>([]);

  // Physical constants:
  // mu_0 = 4 * pi * 10^-7 T*m/A
  const mu0 = 4 * Math.PI * 1e-7;
  const turnsPerMeter = turnsN / solenoidLengthM; // n = N / L

  // Exact Finite Solenoid Axial Field from Biot-Savart Law:
  // B_z(z) = (mu_r * mu_0 * n * I / 2) * [ (z + L/2)/sqrt(R^2 + (z + L/2)^2) - (z - L/2)/sqrt(R^2 + (z - L/2)^2) ]
  const calculateAxialB = (z: number) => {
    const term1 = (z + solenoidLengthM / 2) / Math.sqrt(solenoidRadiusM * solenoidRadiusM + Math.pow(z + solenoidLengthM / 2, 2));
    const term2 = (z - solenoidLengthM / 2) / Math.sqrt(solenoidRadiusM * solenoidRadiusM + Math.pow(z - solenoidLengthM / 2, 2));
    const bTesla = ((corePermeabilityMuR * mu0 * turnsPerMeter * currentI) / 2) * (term1 - term2);
    return bTesla * 1000; // convert to milliTesla (mT)
  };

  const currentBz_mT = calculateAxialB(probePositionZ);
  const centerBz_mT = calculateAxialB(0);
  const endBz_mT = calculateAxialB(solenoidLengthM / 2);

  // Telemetry Chart: Axial Magnetic Field B_z(z) profile across entire solenoid axis (-L to +L)
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    const span = solenoidLengthM * 1.5;
    const step = span / 25;
    for (let z = -span; z <= span; z += step) {
      points.push({
        t: Number((z * 100).toFixed(1)), // X-axis: Axial position in cm
        axialField_mT: Number(calculateAxialB(z).toFixed(3)),
      });
    }
    return points;
  }, [turnsN, solenoidLengthM, solenoidRadiusM, currentI, corePermeabilityMuR]);

  const recordObservation = () => {
    const rec: SolenoidRecord = {
      turnsN,
      currentI,
      lengthL: Number(solenoidLengthM.toFixed(3)),
      radiusR: Number(solenoidRadiusM.toFixed(3)),
      probeZ: Number((probePositionZ * 100).toFixed(1)),
      axialB_mT: Number(currentBz_mT.toFixed(3)),
      idealCenterB_mT: Number(centerBz_mT.toFixed(3)),
      idealEndB_mT: Number(endBz_mT.toFixed(3)),
    };
    setObservations([...observations, rec]);
  };

  return (
    <ExperimentWorkspace
      title="Biot-Savart Solenoid Axial Flux Density"
      category="Class 10 / Electromagnetism & Field Theory"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setTurnsN(500);
        setSolenoidLengthM(0.25);
        setSolenoidRadiusM(0.03);
        setCurrentI(2.5);
        setProbePositionZ(0.0);
        setCorePermeabilityMuR(1.0);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Map the longitudinal magnetic flux density distribution inside and outside a finite current-carrying solenoid using Biot-Savart law integration, and verify the half-field relationship at the end faces.',
        governingEquations: [
          'Axial Biot-Savart Field: B_z(z) = (μ₀ n I / 2) · [ cos(θ₁) - cos(θ₂) ]',
          'Finite geometry: B_z(z) = (μ₀ n I / 2) · [ (z + L/2)/√(R² + (z+L/2)²) - (z - L/2)/√(R² + (z-L/2)²) ]',
          'Center field (L >> R): B_center ≈ μ₀ · n · I',
          'End-face field: B_end ≈ B_center / 2',
        ],
        procedureSteps: [
          'Configure solenoid turn count N, physical length L, and winding radius R.',
          'Regulate DC drive current I using the precision constant-current laboratory power supply.',
          'Select core material: Air (μ_r = 1) or Ferromagnetic Soft Iron core (μ_r = 350).',
          'Traverse the Hall effect axial gaussmeter probe from z = -20 cm through the center (z = 0) to z = +20 cm.',
          'Observe the plateau of uniform flux density in the central core and exactly 50% drop at the geometric ends.',
        ],
        apparatusList: [
          'Precision helically wound copper solenoid on non-magnetic acrylic former',
          'Digital axial Hall effect gaussmeter probe with micrometer traverse bench',
          'Linear regulated DC bench power supply (0-5 A, 0-30 V)',
          'Soft-iron and laminated silicon-steel magnetic core inserts',
        ],
        realWorldApplication:
          'Magnetic Resonance Imaging (MRI) superconducting magnet coils, particle accelerator quadrupole focussing, electromechanical linear solenoids, and magnetic levitation rail systems.',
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
          <color attach="background" args={['#050a14']} />
          <ambientLight intensity={0.5} />
          <directionalLight
            position={[5, 7, 5]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-4, 2, -2]} intensity={0.4} color="#06b6d4" />
          <Solenoid3DViewport
            currentI={currentI}
            turnsN={turnsN}
            solenoidLengthM={solenoidLengthM}
            solenoidRadiusM={solenoidRadiusM}
            probePositionZ={probePositionZ}
            corePermeabilityMuR={corePermeabilityMuR}
            isPlaying={isPlaying}
            timeScale={timeScale}
            cameraPreset={cameraPreset}
          />
        </Canvas>
      }
      controlsPanel={
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-blue-600">
                <Sliders className="w-4 h-4" /> Solenoid Configuration
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>DC Current (I)</span>
                <span className="font-mono text-white font-bold">{currentI.toFixed(2)} A</span>
              </div>
              <input
                type="range"
                min={0}
                max={5.0}
                step={0.1}
                value={currentI}
                onChange={(e) => setCurrentI(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Number of Turns (N)</span>
                <span className="font-mono text-white">{turnsN} turns</span>
              </div>
              <input
                type="range"
                min={100}
                max={1500}
                step={50}
                value={turnsN}
                onChange={(e) => setTurnsN(parseInt(e.target.value))}
                className="w-full accent-blue-500"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Linear turn density: {turnsPerMeter.toFixed(0)} turns/m
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Solenoid Length (L)</span>
                <span className="font-mono text-white">{(solenoidLengthM * 100).toFixed(0)} cm</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.5}
                step={0.01}
                value={solenoidLengthM}
                onChange={(e) => setSolenoidLengthM(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Hall Probe Axial Position (z)</span>
                <span className="font-mono text-blue-700 font-bold">
                  {(probePositionZ * 100).toFixed(1)} cm
                </span>
              </div>
              <input
                type="range"
                min={-solenoidLengthM}
                max={solenoidLengthM}
                step={0.005}
                value={probePositionZ}
                onChange={(e) => setProbePositionZ(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                <span>-End</span>
                <span className="text-blue-600">Center (z=0)</span>
                <span>+End</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Core Material</span>
                <span className="font-mono text-white">
                  {corePermeabilityMuR === 1.0 ? 'Air Core (μᵣ = 1)' : 'Soft Iron Core (μᵣ = 350)'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  onClick={() => setCorePermeabilityMuR(1.0)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    corePermeabilityMuR === 1.0
                      ? 'bg-cyan-500/20 border border-cyan-500/50 text-blue-700'
                      : 'bg-black/20 hover:bg-white/5 border border-white/5 text-slate-500'
                  }`}
                >
                  Air Core
                </button>
                <button
                  onClick={() => setCorePermeabilityMuR(350.0)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    corePermeabilityMuR > 1.0
                      ? 'bg-cyan-500/20 border border-cyan-500/50 text-blue-700'
                      : 'bg-black/20 hover:bg-white/5 border border-white/5 text-slate-500'
                  }`}
                >
                  Soft Iron
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={recordObservation}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-blue-700 border border-cyan-500/40 font-semibold text-xs transition-all shadow-lg shadow-cyan-950/40"
          >
            <Plus className="w-4 h-4" /> Record Hall Probe Measurement
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Probe Field B_z(z)
              </span>
              <span className="text-xl font-bold font-mono text-blue-700">
                {currentBz_mT.toFixed(3)}{' '}
                <span className="text-xs font-normal text-slate-500">mT</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                at z = {(probePositionZ * 100).toFixed(1)} cm
              </span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Center Field B(0)
              </span>
              <span className="text-xl font-bold font-mono text-emerald-600">
                {centerBz_mT.toFixed(3)}{' '}
                <span className="text-xs font-normal text-slate-500">mT</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Maximum axial flux</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                End-Face Field B(L/2)
              </span>
              <span className="text-xl font-bold font-mono text-amber-600">
                {endBz_mT.toFixed(3)}{' '}
                <span className="text-xs font-normal text-slate-500">mT</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Ratio: {((endBz_mT / centerBz_mT) * 100).toFixed(1)}% of center
              </span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Turn Density (n)
              </span>
              <span className="text-xl font-bold font-mono text-sky-300">
                {turnsPerMeter.toFixed(0)}{' '}
                <span className="text-xs font-normal text-slate-500">m⁻¹</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">N/L turns per unit length</span>
            </div>
          </div>
        

          <div className="h-64 rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="text-xs font-medium text-slate-500 mb-2 block">
              Longitudinal Field Profile: B_z (mT) vs Axial Coordinate z (cm)
            </span>
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'axialField_mT', color: '#06b6d4', label: 'Axial Field Bz (mT)' },
              ]}
              title="Axial Field Bz vs Position"
              xLabel="z (cm)"
            />
          </div>

          {observations.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Hall Sensor Observation Sheet ({observations.length})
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
                      <th className="p-1.5">Current (A)</th>
                      <th className="p-1.5">z Position (cm)</th>
                      <th className="p-1.5">Measured Bz (mT)</th>
                      <th className="p-1.5">Center B(0) (mT)</th>
                      <th className="p-1.5">Ratio (Bz/B₀)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {observations.map((obs, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="p-1.5">{obs.currentI}</td>
                        <td className="p-1.5 text-blue-700">{obs.probeZ}</td>
                        <td className="p-1.5 text-emerald-600 font-bold">{obs.axialB_mT}</td>
                        <td className="p-1.5 text-slate-700">{obs.idealCenterB_mT}</td>
                        <td className="p-1.5 text-amber-600">
                          {((obs.axialB_mT / obs.idealCenterB_mT) * 100).toFixed(1)}%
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
