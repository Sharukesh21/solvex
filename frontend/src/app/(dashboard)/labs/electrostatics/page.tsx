'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function FieldLine({
  start,
  end,
  curvature,
  color,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  curvature: THREE.Vector3;
  color: string;
}) {
  const curve = useMemo(() => {
    return new THREE.QuadraticBezierCurve3(start, curvature, end);
  }, [start, curvature, end]);

  return (
    <mesh>
      <tubeGeometry args={[curve, 32, 0.03, 8, false]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.6}
        roughness={0.3}
      />
    </mesh>
  );
}

function ElectrostaticsScene({
  q1,
  q2,
  distance,
}: {
  q1: number;
  q2: number;
  distance: number;
}) {
  const halfDist = distance / 2;
  const pos1 = useMemo(() => new THREE.Vector3(-halfDist, 0, 0), [halfDist]);
  const pos2 = useMemo(() => new THREE.Vector3(halfDist, 0, 0), [halfDist]);

  // Construct electric field line bridges
  const fieldCurves = useMemo(() => {
    const lines = [];
    const arcCount = 8;
    const isOpposite = (q1 > 0 && q2 < 0) || (q1 < 0 && q2 > 0);

    for (let i = 0; i < arcCount; i++) {
      const theta = (i / arcCount) * Math.PI * 2;
      const height = Math.sin(theta) * (distance * 0.45);
      const depth = Math.cos(theta) * (distance * 0.45);

      if (isOpposite) {
        // Flux lines arching directly from Q1 to Q2
        const midPoint = new THREE.Vector3(0, height, depth);
        lines.push({
          start: pos1,
          end: pos2,
          mid: midPoint,
          color: '#a855f7',
        });
      } else {
        // Repelling flared flux curves
        const flare1 = new THREE.Vector3(
          -halfDist * 1.6,
          height * 1.5,
          depth * 1.5
        );
        const flare2 = new THREE.Vector3(
          halfDist * 1.6,
          height * 1.5,
          depth * 1.5
        );
        lines.push({
          start: pos1,
          end: flare1,
          mid: new THREE.Vector3(-halfDist, height * 0.8, depth * 0.8),
          color: '#6366f1',
        });
        lines.push({
          start: pos2,
          end: flare2,
          mid: new THREE.Vector3(halfDist, height * 0.8, depth * 0.8),
          color: '#38bdf8',
        });
      }
    }
    return lines;
  }, [pos1, pos2, distance, q1, q2]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.2} />

      {/* Charge Q1 */}
      <group position={pos1.toArray()}>
        <mesh>
          <sphereGeometry args={[0.55, 32, 32]} />
          <meshStandardMaterial
            color={q1 >= 0 ? '#ef4444' : '#3b82f6'}
            emissive={q1 >= 0 ? '#dc2626' : '#2563eb'}
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>
        <pointLight
          color={q1 >= 0 ? '#ef4444' : '#3b82f6'}
          intensity={2}
          distance={4}
        />
        <Text position={[0, 0.85, 0]} color="#ffffff" fontSize={0.28}>
          {`q₁ = ${q1 > 0 ? '+' : ''}${q1} μC`}
        </Text>
      </group>

      {/* Charge Q2 */}
      <group position={pos2.toArray()}>
        <mesh>
          <sphereGeometry args={[0.55, 32, 32]} />
          <meshStandardMaterial
            color={q2 >= 0 ? '#ef4444' : '#3b82f6'}
            emissive={q2 >= 0 ? '#dc2626' : '#2563eb'}
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>
        <pointLight
          color={q2 >= 0 ? '#ef4444' : '#3b82f6'}
          intensity={2}
          distance={4}
        />
        <Text position={[0, 0.85, 0]} color="#ffffff" fontSize={0.28}>
          {`q₂ = ${q2 > 0 ? '+' : ''}${q2} μC`}
        </Text>
      </group>

      {/* Electric Field Lines */}
      {fieldCurves.map((curve, idx) => (
        <FieldLine
          key={idx}
          start={curve.start}
          end={curve.end}
          curvature={curve.mid}
          color={curve.color}
        />
      ))}

      {/* Distance Ruler Line between Charges */}
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry
          args={[0.02, 0.02, distance, 16]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <meshBasicMaterial color="#64748b" />
      </mesh>
      <Text position={[0, -1.2, 0]} color="#cbd5e1" fontSize={0.22}>
        {`r = ${distance.toFixed(1)} m`}
      </Text>

      {/* Floor */}
      <gridHelper
        args={[18, 18, '#334155', '#1e293b']}
        position={[0, -2.5, 0]}
      />
      <OrbitControls />
    </>
  );
}

export default function ElectrostaticsLab() {
  const [q1, setQ1] = useState(5);
  const [q2, setQ2] = useState(-5);
  const [distance, setDistance] = useState(4);

  // Coulomb's Law Calculation: F = k * |q1 * q2| / r^2
  // k ≈ 8.99e9 N·m²/C²
  const force = useMemo(() => {
    const k = 8.99e9;
    const q1C = q1 * 1e-6;
    const q2C = q2 * 1e-6;
    const fVal = (k * Math.abs(q1C * q2C)) / (distance * distance);
    return fVal;
  }, [q1, q2, distance]);

  const isAttractive = (q1 > 0 && q2 < 0) || (q1 < 0 && q2 > 0);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            ⚛️ Coulomb&apos;s Law & Electric Field 3D Lab
          </h1>
        </div>
        <div className="flex gap-3 font-mono text-sm">
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-purple-300 border border-purple-900/50">
            F = {force.toFixed(3)} N
          </span>
          <span
            className={`px-3 py-1 rounded-lg border font-semibold ${
              isAttractive
                ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/60 border-rose-800 text-rose-300'
            }`}
          >
            {isAttractive ? 'Attraction (Opposite)' : 'Repulsion (Like)'}
          </span>
        </div>
      </div>

      {/* Main Simulation Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden">
          <Canvas camera={{ position: [0, 3, 8], fov: 45 }}>
            <ElectrostaticsScene q1={q1} q2={q2} distance={distance} />
          </Canvas>

          <div className="absolute bottom-4 left-4 bg-slate-900/85 backdrop-blur-md border border-slate-800 p-3 rounded-xl max-w-md">
            <p className="text-xs text-slate-300 font-mono">
              💡 <strong>Field Line Dynamics:</strong> Red spheres denote positive point charges; blue denote negative.
              Field curves warp continuously in real-time as distance or charge density is tuned.
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">
              Charge Configuration
            </h2>

            {/* Q1 Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Charge Q₁</span>
                <span className="font-mono text-rose-400 font-bold">{q1} μC</span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={q1}
                onChange={(e) => setQ1(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            {/* Q2 Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Charge Q₂</span>
                <span className="font-mono text-cyan-400 font-bold">{q2} μC</span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={q2}
                onChange={(e) => setQ2(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Distance Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Separation Distance (r)</span>
                <span className="font-mono text-indigo-400 font-bold">{distance} m</span>
              </div>
              <input
                type="range"
                min="2"
                max="6"
                step="0.5"
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            {/* Theoretical Coulomb Equation */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Coulomb&apos;s Law Formula
              </h3>
              <p className="font-mono text-xs text-indigo-300 font-bold">
                F = (1 / 4πε₀) · (|q₁ · q₂| / r²)
              </p>
              <p className="text-xs text-slate-400">
                Notice that doubling the separation distance <em>r</em> diminishes electrostatic force by a factor of 4 (inverse-square law).
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <span className="text-xs text-slate-500 block">
              Drag in viewport to inspect 3D radial symmetry of electrostatic flux.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
