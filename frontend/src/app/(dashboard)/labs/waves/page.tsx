'use client';

import { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function WaveMesh({
  amplitude1,
  frequency1,
  amplitude2,
  frequency2,
}: {
  amplitude1: number;
  frequency1: number;
  amplitude2: number;
  frequency2: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const size = 12;
  const segments = 45;

  // Plane geometry
  const geom = useMemo(() => new THREE.PlaneGeometry(size, size, segments, segments), [size, segments]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const posAttr = meshRef.current.geometry.attributes.position;
    const time = state.clock.getElapsedTime();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);

      // Radial distances from two virtual wave sources
      const r1 = Math.sqrt((x + 2.5) ** 2 + y ** 2);
      const r2 = Math.sqrt((x - 2.5) ** 2 + y ** 2);

      // Superposition: z = A1*sin(k1*r1 - w1*t) + A2*sin(k2*r2 - w2*t)
      const z1 = amplitude1 * Math.sin(r1 * 2 - time * frequency1 * 3);
      const z2 = amplitude2 * Math.sin(r2 * 2 - time * frequency2 * 3);

      posAttr.setZ(i, z1 + z2);
    }

    posAttr.needsUpdate = true;
    meshRef.current.geometry.computeVertexNormals();
  });

  return (
    <group rotation={[-Math.PI / 2.5, 0, 0]}>
      <mesh ref={meshRef} geometry={geom}>
        <meshStandardMaterial
          color="#0d9488"
          emissive="#115e59"
          emissiveIntensity={0.6}
          roughness={0.2}
          metalness={0.8}
          wireframe={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Source S1 */}
      <mesh position={[-2.5, 0, 0.2]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <Text position={[-2.5, 0, 0.6]} color="#38bdf8" fontSize={0.3}>
        Source 1
      </Text>

      {/* Source S2 */}
      <mesh position={[2.5, 0, 0.2]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshBasicMaterial color="#a855f7" />
      </mesh>
      <Text position={[2.5, 0, 0.6]} color="#a855f7" fontSize={0.3}>
        Source 2
      </Text>
    </group>
  );
}

export default function WavesLab() {
  const [amp1, setAmp1] = useState(0.5);
  const [freq1, setFreq1] = useState(1.5);
  const [amp2, setAmp2] = useState(0.5);
  const [freq2, setFreq2] = useState(1.5);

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
            🌊 3D Wave Superposition & Interference Lab
          </h1>
        </div>
        <div className="flex gap-3 font-mono text-sm">
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-teal-300 border border-teal-900/50">
            A_max = {(amp1 + amp2).toFixed(2)} m (Constructive)
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-amber-300 border border-amber-900/50">
            A_min = {Math.abs(amp1 - amp2).toFixed(2)} m (Destructive)
          </span>
        </div>
      </div>

      {/* Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden">
          <Canvas camera={{ position: [0, 8, 11], fov: 45 }}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 15, 10]} intensity={1.5} />
            <pointLight position={[0, 4, 3]} intensity={1} />
            <WaveMesh
              amplitude1={amp1}
              frequency1={freq1}
              amplitude2={amp2}
              frequency2={freq2}
            />
            <gridHelper args={[20, 20, '#334155', '#1e293b']} position={[0, -2, 0]} />
            <OrbitControls />
          </Canvas>

          <div className="absolute bottom-4 left-4 bg-slate-900/85 backdrop-blur-md border border-slate-800 p-3 rounded-xl max-w-md">
            <p className="text-xs text-slate-300 font-mono">
              🌊 <strong>Interference Pattern:</strong> High ripples display constructive antinodes where wave peaks synchronize. Flat troughs reflect destructive interference.
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">
              Wave Oscillators
            </h2>

            {/* Source 1 */}
            <div className="space-y-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wide">
                Source 1 (Cyan)
              </span>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Amplitude (A₁)</span>
                  <span className="font-mono text-cyan-400">{amp1} m</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.2"
                  step="0.1"
                  value={amp1}
                  onChange={(e) => setAmp1(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Frequency (f₁)</span>
                  <span className="font-mono text-cyan-400">{freq1} Hz</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.2"
                  value={freq1}
                  onChange={(e) => setFreq1(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Source 2 */}
            <div className="space-y-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-xs font-bold text-purple-400 uppercase tracking-wide">
                Source 2 (Purple)
              </span>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Amplitude (A₂)</span>
                  <span className="font-mono text-purple-400">{amp2} m</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.2"
                  step="0.1"
                  value={amp2}
                  onChange={(e) => setAmp2(Number(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Frequency (f₂)</span>
                  <span className="font-mono text-purple-400">{freq2} Hz</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.2"
                  value={freq2}
                  onChange={(e) => setFreq2(Number(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Math Formula Card */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-xs text-slate-300">
              <p className="text-emerald-400 font-bold uppercase font-sans">Superposition Law:</p>
              <p>y(x,t) = y₁(x,t) + y₂(x,t)</p>
              <p className="text-[11px] text-slate-400 font-sans mt-1">
                When frequencies match, a coherent interference fringe lattice emerges across the medium.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <button
              onClick={() => {
                setAmp1(0.6);
                setAmp2(0.6);
                setFreq1(1.5);
                setFreq2(1.5);
              }}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition"
            >
              Reset to Coherent Standing Wave
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
