'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function MetreBridgeScene({
  jockeyCm,
  knownR,
  unknownX,
  galvanometerDeflection,
}: {
  jockeyCm: number;
  knownR: number;
  unknownX: number;
  galvanometerDeflection: number;
}) {
  const wireLength3D = 7.0; // scales 100 cm into 7.0 units in 3D
  const jockeyPos3D = -wireLength3D / 2 + (jockeyCm / 100) * wireLength3D;

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 8]} intensity={1.5} />
      <pointLight position={[0, 3, 2]} intensity={0.8} />

      {/* Heavy Polished Wooden Base Board */}
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[8.6, 0.35, 3.6]} />
        <meshStandardMaterial color="#3b1d07" roughness={0.4} metalness={0.1} />
      </mesh>

      {/* L-Shaped & Central Copper Strips on the Board */}
      {/* Left L-Strip */}
      <mesh position={[-3.6, 0.05, 0.5]}>
        <boxGeometry args={[0.5, 0.06, 2.2]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Right L-Strip */}
      <mesh position={[3.6, 0.05, 0.5]}>
        <boxGeometry args={[0.5, 0.06, 2.2]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Central Strip */}
      <mesh position={[0, 0.05, 1.2]}>
        <boxGeometry args={[3.2, 0.06, 0.4]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* 1-Meter Manganin/Constantan Uniform Wire */}
      <mesh position={[0, 0.05, -0.6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, wireLength3D, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} emissive="#0284c7" emissiveIntensity={0.2} />
      </mesh>

      {/* Meter Ruler Markings underneath the wire */}
      <mesh position={[0, 0.01, -0.85]}>
        <boxGeometry args={[wireLength3D, 0.02, 0.35]} />
        <meshStandardMaterial color="#fef08a" roughness={0.7} />
      </mesh>
      <Text position={[0, 0.03, -0.85]} rotation={[-Math.PI / 2, 0, 0]} color="#1e293b" fontSize={0.18}>
        0 cm ──────────────── 50 cm ──────────────── 100 cm
      </Text>

      {/* Known Resistance Box (R) on Left Gap */}
      <group position={[-1.8, 0.4, 1.2]}>
        <mesh>
          <boxGeometry args={[1.2, 0.6, 0.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
        <Text position={[0, 0.35, 0]} color="#38bdf8" fontSize={0.2}>
          {`R = ${knownR} Ω`}
        </Text>
      </group>

      {/* Unknown Resistance Coil (X) on Right Gap */}
      <group position={[1.8, 0.4, 1.2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.08, 16, 32]} />
          <meshStandardMaterial color="#ea580c" metalness={0.8} roughness={0.2} />
        </mesh>
        <Text position={[0, 0.45, 0]} color="#fb923c" fontSize={0.2}>
          {`X (Unknown)`}
        </Text>
      </group>

      {/* Movable Knife-Edge Jockey */}
      <group position={[jockeyPos3D, 0.4, -0.6]}>
        {/* Insulated handle */}
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.5, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Brass knife wedge touching the wire */}
        <mesh position={[0, -0.15, 0]}>
          <coneGeometry args={[0.08, 0.35, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.9} />
        </mesh>
        <Text position={[0, 0.7, 0]} color="#38bdf8" fontSize={0.22}>
          {`Jockey: ${jockeyCm.toFixed(1)} cm`}
        </Text>
      </group>

      {/* Sensitive Center-Zero Galvanometer */}
      <group position={[0, 0.6, 2.6]}>
        <mesh>
          <cylinderGeometry args={[0.8, 0.8, 0.4, 32]} />
          <meshStandardMaterial color="#090d16" metalness={0.5} roughness={0.2} />
        </mesh>
        {/* Dial Face */}
        <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.7, 32]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
        {/* Deflecting Galvanometer Needle */}
        <group position={[0, 0.24, 0]} rotation={[-Math.PI / 2, 0, (galvanometerDeflection * Math.PI) / 180]}>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.02, 0.55, 0.01]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </group>
        <Text position={[0, 0.24, 0.5]} rotation={[-Math.PI / 2, 0, 0]} color="#0f172a" fontSize={0.16}>
          -30  0  +30
        </Text>
        <Text position={[0, -0.35, 0]} color="#94a3b8" fontSize={0.2}>
          Galvanometer
        </Text>
      </group>

      {/* Grid Floor */}
      <gridHelper args={[20, 20, '#334155', '#1e293b']} position={[0, -0.38, 0]} />
      <OrbitControls maxPolarAngle={Math.PI / 2 + 0.1} />
    </>
  );
}

export default function MetreBridgeLab() {
  const [knownR, setKnownR] = useState(4.0);
  const [unknownXTarget] = useState(6.0); // Exact hidden value to determine
  const [jockeyCm, setJockeyCm] = useState(35.0);
  const [endCorrectionLeft, setEndCorrectionLeft] = useState(0.25); // End-correction alpha (cm)
  const [endCorrectionRight, setEndCorrectionRight] = useState(0.18); // End-correction beta (cm)
  const [wireDiameterMm, setWireDiameterMm] = useState(0.42); // Wire gauge diameter in mm
  const [wireLengthM, setWireLengthM] = useState(1.0); // Sample wire length in m
  const [observationTable, setObservationTable] = useState<Array<{
    id: number;
    knownR: number;
    l1: number;
    l2: number;
    calculatedX: number;
  }>>([]);

  // Wheatstone null condition with parasitic copper end-corrections:
  // (knownR / unknownXTarget) = (l1 + alpha) / (100 - l1 + beta)
  const trueNullPoint = useMemo(() => {
    const ratio = knownR / unknownXTarget;
    const l1 = (ratio * (100 + endCorrectionRight) - endCorrectionLeft) / (1 + ratio);
    return Math.max(2, Math.min(98, l1));
  }, [knownR, unknownXTarget, endCorrectionLeft, endCorrectionRight]);

  // Galvanometer deflection: 0 when jockey == trueNullPoint
  const galvanometerDeflection = useMemo(() => {
    const error = jockeyCm - trueNullPoint;
    return Math.max(-45, Math.min(45, error * 3.5));
  }, [jockeyCm, trueNullPoint]);

  // Calculated X with end-corrections applied: X_calc = R * (100 - l1 + beta) / (l1 + alpha)
  const calculatedX = useMemo(() => {
    if (jockeyCm <= 0 || jockeyCm >= 100) return 0;
    const l1Effective = jockeyCm + endCorrectionLeft;
    const l2Effective = (100 - jockeyCm) + endCorrectionRight;
    return (knownR * l2Effective) / l1Effective;
  }, [knownR, jockeyCm, endCorrectionLeft, endCorrectionRight]);

  // Specific Resistance (Resistivity) calculation: rho = (X * pi * r^2) / L
  const specificResistance = useMemo(() => {
    const radiusM = (wireDiameterMm / 2) * 1e-3;
    const areaM2 = Math.PI * radiusM * radiusM;
    return (calculatedX * areaM2) / wireLengthM;
  }, [calculatedX, wireDiameterMm, wireLengthM]);

  const isBalanced = Math.abs(galvanometerDeflection) < 0.5;

  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 md:p-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 liquid-glass p-5 rounded-2xl border border-white/10 shadow-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-700 text-xs font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🎛️</span>
              <h1 className="text-lg md:text-xl font-bold text-white">
                Metre Bridge & Specific Resistance (Class 12)
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-400/30 text-rose-300 text-[10px] font-mono">
                TN Class 12 Practical #1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Wheatstone Bridge balance principle. Slide jockey along the 1-meter wire to achieve null deflection (0).
            </p>
          </div>
        </div>

        <div className="flex gap-3 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-blue-700">
            l₁ = {jockeyCm.toFixed(1)} cm
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-amber-600">
            (100 - l₁) = {(100 - jockeyCm).toFixed(1)} cm
          </span>
          <span className={`px-3 py-1.5 rounded-xl border font-bold ${
            isBalanced
              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-600 animate-pulse'
              : 'bg-white/5 border-white/10 text-slate-500'
          }`}>
            {isBalanced ? '✓ NULL BALANCED (I_g = 0)' : `Deflection: ${galvanometerDeflection.toFixed(1)}°`}
          </span>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Simulation Canvas */}
        <div className="lg:col-span-3 liquid-glass rounded-3xl relative overflow-hidden border border-white/10 shadow-2xl bg-[#060911]">
          <Canvas camera={{
            position: [5.5, 4.2, 7.2],
            fov: 46,
            near: 0.1,
            far: 100,
          }}>
            <MetreBridgeScene
              jockeyCm={jockeyCm}
              knownR={knownR}
              unknownX={unknownXTarget}
              galvanometerDeflection={galvanometerDeflection}
            />
          </Canvas>

          {/* Balance Indicator Overlay */}
          <div className="absolute top-4 left-4">
            {isBalanced ? (
              <div className="px-4 py-2 rounded-xl bg-emerald-600/90 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 backdrop-blur-md flex items-center gap-2">
                <span>🎯 Null Point Achieved!</span>
                <span>Unknown Resistance X = {calculatedX.toFixed(2)} Ω</span>
              </div>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-slate-900/80 text-slate-700 text-xs font-mono border border-white/10 backdrop-blur-md">
                Slide the jockey until the red galvanometer needle aligns with 0.
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto liquid-glass p-6 rounded-3xl border border-white/10">
          <div className="space-y-6">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono border-b border-white/10 pb-2">
              Bridge Controls
            </h2>

            {/* Practical Observation Sheet & Resistivity Analytics */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Observation Sheet</span>
                <button
                  onClick={() => {
                    setObservationTable(prev => [
                      ...prev,
                      {
                        id: prev.length + 1,
                        knownR,
                        l1: Number(jockeyCm.toFixed(1)),
                        l2: Number((100 - jockeyCm).toFixed(1)),
                        calculatedX: Number(calculatedX.toFixed(2)),
                      }
                    ]);
                  }}
                  className="px-2.5 py-1 text-[11px] font-mono bg-cyan-600/80 hover:bg-cyan-500 text-white rounded-lg transition"
                >
                  + Record Reading
                </button>
              </div>

              {observationTable.length > 0 && (
                <div className="space-y-1 max-h-36 overflow-y-auto text-[11px] font-mono bg-black/40 p-2 rounded-xl border border-white/5">
                  <div className="grid grid-cols-4 text-slate-500 font-bold border-b border-white/10 pb-1">
                    <span>R (Ω)</span>
                    <span>l₁ (cm)</span>
                    <span>l₂ (cm)</span>
                    <span>X (Ω)</span>
                  </div>
                  {observationTable.map(row => (
                    <div key={row.id} className="grid grid-cols-4 text-blue-700">
                      <span>{row.knownR}</span>
                      <span>{row.l1}</span>
                      <span>{row.l2}</span>
                      <span className="font-bold text-amber-600">{row.calculatedX}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Specific Resistance Result */}
              <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-500/20 text-xs font-mono space-y-1">
                <div className="text-slate-500">Specific Resistance (ρ):</div>
                <div className="text-emerald-400 font-bold text-sm">
                  {specificResistance.toExponential(3)} Ω·m
                </div>
              </div>
            </div>

            {/* Jockey Position Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Jockey Position (l₁)</span>
                <span className="font-mono text-blue-600 font-bold">{jockeyCm.toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min="5"
                max="95"
                step="0.2"
                value={jockeyCm}
                onChange={(e) => setJockeyCm(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>5.0 cm</span>
                <span>50.0 cm</span>
                <span>95.0 cm</span>
              </div>
            </div>

            {/* Known Resistance Box Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Resistance Box (R)</span>
                <span className="font-mono text-amber-600 font-bold">{knownR} Ω</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={knownR}
                onChange={(e) => setKnownR(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            {/* Formula Breakdown Card */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5 font-mono text-xs text-slate-700">
              <p className="text-indigo-400 font-bold uppercase font-sans tracking-wide">
                Wheatstone Bridge Relation:
              </p>
              <p className="text-blue-700 font-bold">X = R · [(100 - l₁) / l₁]</p>
              <p className="text-slate-700 pt-1">
                Current estimate: <strong>{calculatedX.toFixed(2)} Ω</strong>
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <button
              onClick={() => setJockeyCm(parseFloat(trueNullPoint.toFixed(1)))}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-700 border border-white/10 transition"
            >
              Auto-Align to Balance Point 🎯
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
