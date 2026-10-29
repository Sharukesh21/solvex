'use client';

import { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Float } from '@react-three/drei';
import * as THREE from 'three';

// Electron particles traveling inside the wire loop
function ElectronStream({ current, wirePath }: { current: number; wirePath: THREE.Vector3[] }) {
  const count = 35;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Compute total curve length
  const curve = useMemo(() => new THREE.CatmullRomCurve3(wirePath, true, 'catmullrom', 0.1), [wirePath]);

  useFrame((state, delta) => {
    if (!meshRef.current || current <= 0) return;
    const speed = (current / 2) * 0.15;
    const time = state.clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      const offset = i / count;
      const t = (offset + time * speed) % 1;
      const pos = curve.getPointAt(t);
      dummy.position.copy(pos);
      dummy.scale.setScalar(0.08 + Math.sin(time * 3 + i) * 0.015);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial
        color="#38bdf8"
        emissive="#0284c7"
        emissiveIntensity={1.2}
        roughness={0.2}
      />
    </instancedMesh>
  );
}

// Complete 3D Circuit Setup
function CircuitScene({
  voltage,
  resistance,
  current,
}: {
  voltage: number;
  resistance: number;
  current: number;
}) {
  // Wire path forming a rounded rectangle loop
  const wirePoints = useMemo(
    () => [
      new THREE.Vector3(-3, 1.5, 0),
      new THREE.Vector3(0, 1.5, 0),
      new THREE.Vector3(3, 1.5, 0),
      new THREE.Vector3(3, -1.5, 0),
      new THREE.Vector3(0, -1.5, 0),
      new THREE.Vector3(-3, -1.5, 0),
    ],
    []
  );

  const tubeCurve = useMemo(
    () => new THREE.CatmullRomCurve3(wirePoints, true, 'catmullrom', 0.1),
    [wirePoints]
  );

  const glowIntensity = Math.min(2.5, current * 0.4);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <pointLight position={[0, 0, 3]} intensity={0.8} />

      {/* Primary Copper Wire Conduit */}
      <mesh>
        <tubeGeometry args={[tubeCurve, 128, 0.08, 16, true]} />
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.8}
          roughness={0.2}
          emissive="#38bdf8"
          emissiveIntensity={glowIntensity * 0.15}
        />
      </mesh>

      {/* Electron Particle Flow */}
      <ElectronStream current={current} wirePath={wirePoints} />

      {/* Battery Assembly on Left Side */}
      <group position={[-3, 0, 0]}>
        {/* Main Battery Casing */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 1.6, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Positive Terminal (Red top) */}
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.2, 24]} />
          <meshStandardMaterial color="#ef4444" metalness={0.4} roughness={0.3} />
        </mesh>
        {/* Negative Base */}
        <mesh position={[0, -0.85, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.1, 24]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.1} />
        </mesh>
        <Text position={[0, 0, 0.55]} color="#f8fafc" fontSize={0.24} anchorX="center" anchorY="middle">
          {`${voltage}V DC`}
        </Text>
        <Text position={[0, 0.5, 0.55]} color="#ef4444" fontSize={0.28} fontWeight="bold">
          +
        </Text>
        <Text position={[0, -0.5, 0.55]} color="#94a3b8" fontSize={0.28} fontWeight="bold">
          -
        </Text>
      </group>

      {/* Resistor Assembly on Right Side with Thermal Glow */}
      <group position={[3, 0, 0]}>
        {/* Ceramic body */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 1.4, 32]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.6}
            emissive="#ea580c"
            emissiveIntensity={Math.min(2.0, (current * current * resistance) / 150)}
          />
        </mesh>
        {/* Color Bands */}
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.08, 32]} />
          <meshBasicMaterial color="#b91c1c" />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.08, 32]} />
          <meshBasicMaterial color="#1d4ed8" />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.08, 32]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.08, 32]} />
          <meshBasicMaterial color="#d4d4d8" />
        </mesh>
        <Text position={[0, 0, 0.5]} color="#ffffff" fontSize={0.22} anchorX="center">
          {`${resistance} Ω`}
        </Text>
      </group>

      {/* Digital Ammeter in Top Leg */}
      <group position={[0, 1.5, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 0.6, 0.5]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.2} />
        </mesh>
        {/* Screen */}
        <mesh position={[0, 0, 0.26]}>
          <planeGeometry args={[1.0, 0.4]} />
          <meshBasicMaterial color="#022c22" />
        </mesh>
        <Text position={[0, 0, 0.28]} color="#34d399" fontSize={0.22} font="/fonts/monospace">
          {`${current.toFixed(2)} A`}
        </Text>
        <Text position={[0, -0.45, 0]} color="#94a3b8" fontSize={0.16}>
          Ammeter
        </Text>
      </group>

      {/* Voltmeter Connected Across Resistor */}
      <group position={[1.5, -1.5, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 0.6, 0.5]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.26]}>
          <planeGeometry args={[1.0, 0.4]} />
          <meshBasicMaterial color="#1e1b4b" />
        </mesh>
        <Text position={[0, 0, 0.28]} color="#818cf8" fontSize={0.22}>
          {`${voltage.toFixed(1)} V`}
        </Text>
        <Text position={[0, -0.45, 0]} color="#94a3b8" fontSize={0.16}>
          Voltmeter
        </Text>
      </group>

      {/* Grid Floor */}
      <gridHelper args={[16, 16, '#334155', '#1e293b']} position={[0, -2.6, 0]} />
      <OrbitControls enablePan={true} enableZoom={true} maxPolarAngle={Math.PI / 2 + 0.1} />
    </>
  );
}

export default function ElectricityLab() {
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);

  const current = useMemo(() => {
    return resistance > 0 ? voltage / resistance : 0;
  }, [voltage, resistance]);

  const power = useMemo(() => voltage * current, [voltage, current]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            ⚡ Circuit & Ohm&apos;s Law 3D Simulation
          </h1>
        </div>
        <div className="flex gap-4 font-mono text-sm">
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-indigo-300 border border-indigo-900/50">
            V = {voltage} V
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-amber-300 border border-amber-900/50">
            R = {resistance} Ω
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-emerald-300 border border-emerald-900/50">
            I = {current.toFixed(2)} A
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-rose-300 border border-rose-900/50">
            P = {power.toFixed(1)} W
          </span>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden">
          <Canvas camera={{ position: [0, 2.5, 6.5], fov: 50 }}>
            <CircuitScene voltage={voltage} resistance={resistance} current={current} />
          </Canvas>

          {/* Overlaid Live Guidance */}
          <div className="absolute bottom-4 left-4 right-4 pointer-events-none flex justify-between items-end">
            <div className="bg-slate-900/85 backdrop-blur-md border border-slate-800 p-3 rounded-xl max-w-md pointer-events-auto">
              <p className="text-xs text-slate-400 font-mono">
                🧪 <strong>Simulation Live:</strong> Glowing blue orbs represent drifting valence electrons.
                Current flow speed scales dynamically according to <em>I = V / R</em>.
              </p>
            </div>
            <div className="bg-slate-900/85 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-400">
              Drag to Rotate | Scroll to Zoom
            </div>
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">
              Parameters
            </h2>

            {/* Voltage Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Voltage Source</span>
                <span className="font-mono text-cyan-400 font-bold">{voltage} V</span>
              </div>
              <input
                type="range"
                min="1"
                max="48"
                step="1"
                value={voltage}
                onChange={(e) => setVoltage(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>1V (Dry Cell)</span>
                <span>48V (Pack)</span>
              </div>
            </div>

            {/* Resistance Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Load Resistance</span>
                <span className="font-mono text-amber-400 font-bold">{resistance} Ω</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={resistance}
                onChange={(e) => setResistance(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>1Ω (High Load)</span>
                <span>50Ω (High Resist)</span>
              </div>
            </div>

            {/* Formula Explainer */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Ohm&apos;s Law Relation
              </h3>
              <p className="font-mono text-sm text-indigo-300 font-bold">
                I = V / R = {voltage} / {resistance} = {current.toFixed(2)} A
              </p>
              <p className="text-xs text-slate-400">
                Joule heating dissipation: <strong>P = I²R = {power.toFixed(1)} W</strong>.
                Notice the thermal emissive core of the resistor intensifies under high load.
              </p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <span className="text-xs text-slate-500 block uppercase font-semibold">Test Presets</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setVoltage(12);
                  setResistance(12);
                }}
                className="p-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                12V Car Bulb (1A)
              </button>
              <button
                onClick={() => {
                  setVoltage(24);
                  setResistance(4);
                }}
                className="p-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                High Heat (6A)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
