'use client';

import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ExperimentWorkspace } from '@/components/labs/ExperimentWorkspace';
import { Hydrometer3DViewport } from '@/components/labs/Hydrometer3DViewport';
import { RealtimeTelemetryChart, DataPoint } from '@/components/labs/RealtimeTelemetryChart';
import { Gauge, Sliders, Plus, Download, Droplet, Award, CheckCircle2 } from 'lucide-react';

interface ObservationRecord {
  liquid: string;
  wAir: number;
  wLiquid: number;
  stemSubmergedCm: number;
  calcDensity: number;
  specificGravity: number;
  trueSG: number;
}

export default function HydrometerSGLabPage() {
  // Test liquids: Water (1000), Brine (1150), Alcohol (790), Glycerin (1260), Unknown X (920)
  const liquids = [
    { name: 'Pure Water (4°C Reference)', density: 1000, color: 'text-blue-600' },
    { name: 'Saturated Brine (Salt Solution)', density: 1150, color: 'text-blue-400' },
    { name: 'Industrial Ethanol (Spirit)', density: 789, color: 'text-emerald-400' },
    { name: 'Pure Glycerol / Glycerin', density: 1260, color: 'text-amber-600' },
    { name: 'Unknown Engine Lubricant X', density: 915, color: 'text-purple-600' },
  ];

  const [selectedLiquidIdx, setSelectedLiquidIdx] = useState<number>(0);
  const [hydrometerMassG, setHydrometerMassG] = useState<number>(45); // Total mass M in grams
  const [stemDiameterMm, setStemDiameterMm] = useState<number>(6.0); // Stem diameter d in mm
  const [bulbVolumeCm3, setBulbVolumeCm3] = useState<number>(35); // Lower weighted bulb volume
  const [solidDensity, setSolidDensity] = useState<number>(2700); // For dual pycnometer test (Aluminum)

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'front' | 'top' | 'instrument'>('orbit');
  const [observations, setObservations] = useState<ObservationRecord[]>([]);

  const currentLiquid = liquids[selectedLiquidIdx];
  const rhoFluid = currentLiquid.density; // kg/m^3
  const rhoRefWater = 1000; // Reference density kg/m^3

  // Physical calculations for Hydrometer
  // Stem cross-sectional area A = pi * (d/2)^2 in m^2
  const stemRadiusM = (stemDiameterMm / 2) * 1e-3;
  const stemAreaM2 = Math.PI * stemRadiusM * stemRadiusM;
  const bulbVolumeM3 = bulbVolumeCm3 * 1e-6;
  const hydrometerMassKg = hydrometerMassG * 1e-3;

  // At equilibrium: Total Weight = Buoyant Force -> M * g = rho_fluid * V_submerged * g
  // V_submerged = bulbVolume + stemArea * h_stem
  // h_stem = (M / rho_fluid - bulbVolume) / stemArea
  const totalSubmergedVolumeM3 = hydrometerMassKg / rhoFluid;
  const stemSubmergedVolM3 = Math.max(0, totalSubmergedVolumeM3 - bulbVolumeM3);
  const stemDraftM = stemSubmergedVolM3 / stemAreaM2;
  const stemDraftCm = stemDraftM * 100;

  // Specific Gravity: SG = rho_sample / rho_water
  const trueSG = rhoFluid / rhoRefWater;

  // Archimedes Loss-of-Weight method (Hydrostatic Balance):
  const sampleVolumeM3 = 50e-6; // 50 cm^3 solid test piece
  const wAirN = (solidDensity * sampleVolumeM3) * 9.81;
  const buoyantLossN = (rhoFluid * sampleVolumeM3) * 9.81;
  const wLiquidN = Math.max(0, wAirN - buoyantLossN);
  const sgByArchimedes = wAirN / (wAirN - (wAirN - (rhoRefWater * sampleVolumeM3 * 9.81)));

  // Telemetry chart data: Hydrometer draft depth vs liquid density
  const chartData: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = [];
    for (let rho = 700; rho <= 1350; rho += 50) {
      const vSub = hydrometerMassKg / rho;
      const vStem = Math.max(0, vSub - bulbVolumeM3);
      const hCm = (vStem / stemAreaM2) * 100;
      points.push({
        t: rho, // X-axis: Liquid density kg/m3
        draftDepthCm: Number(hCm.toFixed(2)),
        specificGravity: Number((rho / 1000).toFixed(3)),
      });
    }
    return points;
  }, [hydrometerMassKg, bulbVolumeM3, stemAreaM2]);

  const recordObservation = () => {
    const rec: ObservationRecord = {
      liquid: currentLiquid.name,
      wAir: Number(wAirN.toFixed(3)),
      wLiquid: Number(wLiquidN.toFixed(3)),
      stemSubmergedCm: Number(stemDraftCm.toFixed(2)),
      calcDensity: Number(rhoFluid.toFixed(1)),
      specificGravity: Number(trueSG.toFixed(3)),
      trueSG: Number(trueSG.toFixed(3)),
    };
    setObservations([...observations, rec]);
  };

  return (
    <ExperimentWorkspace
      title="Specific Gravity & Hydrometer Metrology"
      category="Class 9 / Fluid Mechanics & Hydrostatics"
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying(!isPlaying)}
      onReset={() => {
        setSelectedLiquidIdx(0);
        setHydrometerMassG(45);
        setStemDiameterMm(6.0);
        setBulbVolumeCm3(35);
      }}
      timeScale={timeScale}
      onChangeTimeScale={setTimeScale}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors(!showVectors)}
      cameraPreset={cameraPreset}
      onChangeCameraPreset={setCameraPreset}
      theoryContent={{
        objective:
          'Determine the relative density (specific gravity) of unknown liquids using calibrated precision hydrometers and hydrostatic balance loss-of-weight principle.',
        governingEquations: [
          'Relative Density (Specific Gravity): SG = ρ_liquid / ρ_water(4°C)',
          'Hydrometer equilibrium condition: M_total = ρ_liquid · [V_bulb + A_stem · h_stem]',
          'Stem draft depth: h_stem = (M / ρ_liquid - V_bulb) / A_stem',
          'Archimedes balance method: SG = W_air / (W_air - W_liquid)',
        ],
        procedureSteps: [
          'Fill the graduated 500 mL test cylinder with the specimen liquid at standard 20°C calibration temp.',
          'Gently rotate and release the weighted bulb hydrometer into the liquid center, avoiding cylinder wall friction.',
          'Read the liquid meniscus at eye-level on the graduated glass stem scale.',
          'Switch between test liquids (Ethanol, Water, Brine, Glycerin) to observe inverse proportional stem draft depth.',
          'Verify relative density using Archimedes hydrostatic balance loss-of-weight method.',
        ],
        apparatusList: [
          'Precision graduated glass hydrometer with mercury/lead weighted bulb',
          '500 mL borosilicate transparent hydrometer cylinder jar',
          'Laboratory dual-pan hydrostatic balance with specimen sinker',
          'Calibrated density reference standards (Ethanol, Distilled Water, Glycerol)',
        ],
        realWorldApplication:
          'Automotive battery acid (sulfuric acid) charge state testing, dairy milk lactometer purity detection, brewing must specific gravity measurement, and petroleum API gravity assessment.',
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
          <color attach="background" args={['#070b14']} />
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[4, 6, 4]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-3, 2, -2]} intensity={0.4} color="#38bdf8" />
          <Hydrometer3DViewport
            fluidDensityKgM3={rhoFluid}
            referenceDensityKgM3={rhoRefWater}
            hydrometerMassGrams={hydrometerMassG}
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
                <Droplet className="w-4 h-4" /> Specimen Liquid
              </span>
              <span className="font-mono text-blue-700 font-bold">{currentLiquid.density} kg/m³</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {liquids.map((liq, idx) => (
                <button
                  key={liq.name}
                  onClick={() => setSelectedLiquidIdx(idx)}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${
                    selectedLiquidIdx === idx
                      ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-200'
                      : 'bg-black/20 hover:bg-white/5 border border-white/5 text-slate-500'
                  }`}
                >
                  <span>{liq.name}</span>
                  <span className="font-mono text-[11px] opacity-80">{liq.density} kg/m³</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 uppercase tracking-wider">
              <span className="flex items-center gap-1.5 text-sky-400">
                <Sliders className="w-4 h-4" /> Hydrometer Parameters
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Total Instrument Mass (M)</span>
                <span className="font-mono text-white">{hydrometerMassG} g</span>
              </div>
              <input
                type="range"
                min={30}
                max={65}
                step={1}
                value={hydrometerMassG}
                onChange={(e) => setHydrometerMassG(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Stem Diameter (d)</span>
                <span className="font-mono text-white">{stemDiameterMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={4}
                max={10}
                step={0.5}
                value={stemDiameterMm}
                onChange={(e) => setStemDiameterMm(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Bulb Volume</span>
                <span className="font-mono text-white">{bulbVolumeCm3} cm³</span>
              </div>
              <input
                type="range"
                min={25}
                max={50}
                step={1}
                value={bulbVolumeCm3}
                onChange={(e) => setBulbVolumeCm3(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <button
            onClick={recordObservation}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-blue-700 border border-cyan-500/40 font-semibold text-xs transition-all shadow-lg shadow-cyan-950/40"
          >
            <Plus className="w-4 h-4" /> Record Hydrometer Observation
          </button>
        </div>
      }
      telemetryPanel={
        <div className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Specific Gravity (SG)
              </span>
              <span className="text-xl font-bold font-mono text-blue-700">
                {trueSG.toFixed(3)}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">ref: H₂O @ 4°C</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Stem Submerged Draft (h)
              </span>
              <span className="text-xl font-bold font-mono text-emerald-600">
                {stemDraftCm.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">cm</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Scale meniscus line</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Displaced Fluid Mass
              </span>
              <span className="text-xl font-bold font-mono text-sky-300">
                {hydrometerMassG.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">g</span>
              </span>
              <span className="text-[10px] text-emerald-400 block mt-0.5">Equal to hydrometer weight</span>
            </div>

            <div className="p-3 rounded-xl border border-white/10 bg-white/5">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                Archimedes Apparent W
              </span>
              <span className="text-xl font-bold font-mono text-amber-600">
                {wLiquidN.toFixed(3)}{' '}
                <span className="text-xs font-normal text-slate-500">N</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Air: {wAirN.toFixed(3)} N</span>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-cyan-500/20 bg-cyan-950/20 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-semibold text-blue-700 mb-1">
              <CheckCircle2 className="w-4 h-4 text-blue-600" /> Hydrometer Scale Law
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              In denser liquids (Glycerin SG 1.26), the buoyant force per unit depth is higher, causing the stem to ride higher (less submerged). In lighter liquids (Ethanol SG 0.79), the stem sinks deeper. Hence, hydrometer stem scales read higher values towards the lower end!
            </p>
          </div>
        

          <div className="h-64 rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="text-xs font-medium text-slate-500 mb-2 block">
              Hydrometer Calibration Curve: Stem Draft Depth (cm) vs Liquid Density (kg/m³)
            </span>
            <RealtimeTelemetryChart
              data={chartData}
              series={[
                { key: 'draftDepthCm', color: '#06b6d4', label: 'Stem Draft (cm)' },
              ]}
              title="Stem Draft vs Density"
              xLabel="Density (kg/m³)"
            />
          </div>

          {observations.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Recorded Specific Gravity Observations ({observations.length})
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
                      <th className="p-1.5">Liquid</th>
                      <th className="p-1.5">Stem Draft (cm)</th>
                      <th className="p-1.5">SG (Ref H₂O)</th>
                      <th className="p-1.5">True Density (kg/m³)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {observations.map((obs, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="p-1.5 text-blue-700">{obs.liquid}</td>
                        <td className="p-1.5">{obs.stemSubmergedCm}</td>
                        <td className="p-1.5 text-emerald-600">{obs.specificGravity}</td>
                        <td className="p-1.5 text-slate-700">{obs.calcDensity}</td>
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
