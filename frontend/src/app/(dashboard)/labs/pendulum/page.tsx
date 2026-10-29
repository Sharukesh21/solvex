'use client';

import { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function PendulumScene({
  length,
  gravity,
  initialAngleDeg,
  isPlaying,
  onUpdateMetrics,
}: {
  length: number;
  gravity: number;
  initialAngleDeg: number;
  isPlaying: boolean;
  onUpdateMetrics: (time: number, angle: number, velocity: number) => void;
}) {
  const bobGroupRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  const theta0 = (initialAngleDeg * Math.PI) / 180;
  const omega = Math.sqrt(gravity / Math.max(0.2, length));

  useFrame((_, delta) => {
    if (!bobGroupRef.current) return;

    if (isPlaying) {
      timeRef.current += delta;
      const t = timeRef.current;
      // Damped harmonic pendulum angle
      const damping = Math.exp(-0.02 * t);
      const theta = theta0 * Math.cos(omega * t) * damping;
      const omegaVal = -theta0 * omega * Math.sin(omega * t) * damping;

      bobGroupRef.current.rotation.z = theta;
      onUpdateMetrics(t, (theta * 180) / Math.PI, omegaVal);
    } else {
      timeRef.current = 0;
      bobGroupRef.current.rotation.z = theta0;
      onUpdateMetrics(0, initialAngleDeg, 0);
    }
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[8, 12, 6]} intensity={1.5} />
      <pointLight position={[0, 4, 3]} intensity={0.8} />

      {/* Stand Base & Vertical Pillar */}
      <mesh position={[0, -2.8, 0]}>
        <cylinderGeometry args={[1.5, 1.8, 0.25, 32]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-1.2, 0.4, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 6.2, 24]} />
        <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh position={[-0.6, 3.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 1.4, 24]} />
        <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Pivot Clamp */}
      <mesh position={[0, 3.4, 0]}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>

      {/* Swinging Pendulum Group pivoted at (0, 3.4, 0) */}
      <group ref={bobGroupRef} position={[0, 3.4, 0]}>
        {/* Fine Inextensible Thread */}
        <mesh position={[0, -length / 2, 0]}>
          <cylinderGeometry args={[0.015, 0.015, length, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.4} />
        </mesh>

        {/* Brass Metallic Bob */}
        <mesh position={[0, -length, 0]}>
          <sphereGeometry args={[0.32, 32, 32]} />
          <meshStandardMaterial
            color="#eab308"
            emissive="#ca8a04"
            emissiveIntensity={0.5}
            metalness={0.95}
            roughness={0.15}
          />
        </mesh>

        {/* Small hook on bob */}
        <mesh position={[0, -length + 0.35, 0]}>
          <torusGeometry args={[0.06, 0.018, 16, 24]} />
          <meshStandardMaterial color="#713f12" metalness={0.9} />
        </mesh>
      </group>

      {/* Floor & Protractor Grid */}
      <gridHelper args={[16, 16, '#334155', '#1e293b']} position={[0, -2.9, 0]} />
      <OrbitControls maxPolarAngle={Math.PI / 2 + 0.1} />
    </>
  );
}

export default function PendulumLab() {
  const [length, setLength] = useState(3.0);
  const [gravity, setGravity] = useState(9.8);
  const [initialAngle, setInitialAngle] = useState(25);
  const [isPlaying, setIsPlaying] = useState(false);

  const [metrics, setMetrics] = useState({ time: 0, angle: 25, velocity: 0 });

  const theoreticalPeriod = useMemo(() => {
    return 2 * Math.PI * Math.sqrt(length / gravity);
  }, [length, gravity]);

  const frequency = useMemo(() => 1 / theoreticalPeriod, [theoreticalPeriod]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 md:p-6">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 liquid-glass p-5 rounded-2xl border border-white/10 shadow-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">⏱️</span>
              <h1 className="text-lg md:text-xl font-bold text-white">
                Simple Pendulum & Acceleration Due to Gravity (Class 9)
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-[10px] font-mono">
                TN Class 9 Practical #1
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Harmonic oscillation period T = 2π√(L/g). Verify local gravitational field.
            </p>
          </div>
        </div>

        <div className="flex gap-3 font-mono text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-cyan-300">
            T = {theoreticalPeriod.toFixed(2)} s
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-amber-300">
            f = {frequency.toFixed(2)} Hz
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-emerald-300">
            g = {gravity} m/s²
          </span>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Simulation Canvas */}
        <div className="lg:col-span-3 liquid-glass rounded-3xl relative overflow-hidden border border-white/10 shadow-2xl bg-[#060911]">
          <Canvas camera={{ position: [0, 1.5, 7.5], fov: 45 }}>
            <PendulumScene
              length={length}
              gravity={gravity}
              initialAngleDeg={initialAngle}
              isPlaying={isPlaying}
              onUpdateMetrics={(t, ang, vel) => setMetrics({ time: t, angle: ang, velocity: vel })}
            />
          </Canvas>

          {/* Action Overlay */}
          <div className="absolute top-4 left-4 flex gap-2.5">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-xl transition flex items-center gap-2 ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'liquid-glass-button text-white'
              }`}
            >
              {isPlaying ? '⏸ Pause Oscillations' : '▶ Release Bob'}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setMetrics({ time: 0, angle: initialAngle, velocity: 0 });
              }}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold transition"
            >
              ↺ Reset
            </button>
          </div>

          <div className="absolute bottom-4 left-4 liquid-glass px-4 py-2 rounded-xl text-xs font-mono text-slate-300 border border-white/10 flex items-center gap-4">
            <span>Elapsed: <strong>{metrics.time.toFixed(2)}s</strong></span>
            <span>Angle: <strong className="text-cyan-300">{metrics.angle.toFixed(1)}°</strong></span>
            <span>Angular Speed: <strong className="text-indigo-300">{metrics.velocity.toFixed(2)} rad/s</strong></span>
          </div>
        </div>

        {/* Controls Panel */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto liquid-glass p-6 rounded-3xl border border-white/10">
          <div className="space-y-6">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono border-b border-white/10 pb-2">
              Experimental Variables
            </h2>

            {/* String Length Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">String Length (L)</span>
                <span className="font-mono text-cyan-400 font-bold">{length.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="4.5"
                step="0.1"
                value={length}
                disabled={isPlaying}
                onChange={(e) => setLength(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer disabled:opacity-50"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>1.0m (Short)</span>
                <span>4.5m (Long)</span>
              </div>
            </div>

            {/* Initial Amplitude Angle */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Initial Displacement (θ)</span>
                <span className="font-mono text-amber-400 font-bold">{initialAngle}°</span>
              </div>
              <input
                type="range"
                min="5"
                max="45"
                step="1"
                value={initialAngle}
                disabled={isPlaying}
                onChange={(e) => setInitialAngle(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer disabled:opacity-50"
              />
            </div>

            {/* Planetary Gravity Buttons */}
            <div className="space-y-2">
              <span className="text-xs text-slate-300 font-medium block">Gravitational Field</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Moon (1.6)', val: 1.62 },
                  { label: 'Earth (9.8)', val: 9.8 },
                  { label: 'Jupiter (24)', val: 24.8 },
                ].map((g) => (
                  <button
                    key={g.label}
                    onClick={() => setGravity(g.val)}
                    disabled={isPlaying}
                    className={`py-1.5 px-2 text-[10px] font-mono font-bold rounded-xl border transition ${
                      gravity === g.val
                        ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300'
                        : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mathematical Derivation Box */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5 font-mono text-xs text-slate-300">
              <p className="text-indigo-400 font-bold uppercase font-sans tracking-wide">
                Pendulum Time Period Formula:
              </p>
              <p className="text-cyan-300 font-bold">T = 2π √(L / g)</p>
              <p className="text-[11px] text-slate-400 font-sans mt-1">
                Notice that mass does not affect time period — only length and gravitational field dictate oscillation rate.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <span className="text-[11px] text-slate-500 font-mono block">
              Drag in 3D viewport to inspect harmonic restoring forces from any camera angle.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
