'use client';

import { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function MotionSimulation({
  initialVelocity,
  acceleration,
  isPlaying,
  resetSignal,
  onUpdateReadout,
}: {
  initialVelocity: number;
  acceleration: number;
  isPlaying: boolean;
  resetSignal: number;
  onUpdateReadout: (pos: number, vel: number, time: number) => void;
}) {
  const ballRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);
  const trailRef = useRef<THREE.Line>(null);
  const trailPoints = useRef<THREE.Vector3[]>([]);

  useFrame((_, delta) => {
    if (!ballRef.current) return;

    if (isPlaying) {
      // Step simulation forward
      timeRef.current += delta;
      const t = timeRef.current;
      // s = ut + 0.5 * a * t^2
      const x = initialVelocity * t + 0.5 * acceleration * t * t;
      const v = initialVelocity + acceleration * t;

      ballRef.current.position.x = -6 + Math.min(x, 14);
      onUpdateReadout(x, v, t);

      // Record trail points
      if (trailPoints.current.length < 150) {
        trailPoints.current.push(new THREE.Vector3(ballRef.current.position.x, 0.4, 0));
        if (trailRef.current) {
          trailRef.current.geometry.setFromPoints(trailPoints.current);
        }
      }
    }
  });

  // Handle reset
  useMemo(() => {
    timeRef.current = 0;
    trailPoints.current = [];
    if (ballRef.current) {
      ballRef.current.position.x = -6;
    }
    if (trailRef.current) {
      trailRef.current.geometry.setFromPoints([]);
    }
  }, [resetSignal, initialVelocity, acceleration]);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} />
      <pointLight position={[0, 4, 2]} intensity={0.8} />

      {/* Track / Platform */}
      <mesh position={[1, -0.1, 0]}>
        <boxGeometry args={[16, 0.2, 3]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Meter Marks on the track */}
      {[-6, -4, -2, 0, 2, 4, 6, 8].map((mark, i) => (
        <group key={i} position={[mark, 0.05, 1.2]}>
          <mesh>
            <boxGeometry args={[0.04, 0.05, 0.3]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <Text position={[0, 0.2, 0]} color="#94a3b8" fontSize={0.25}>
            {`${(mark + 6) * 2}m`}
          </Text>
        </group>
      ))}

      {/* Trajectory Trail */}
      {/* @ts-ignore */}
      <line ref={trailRef as any}>
        <bufferGeometry />
        <lineBasicMaterial color="#38bdf8" linewidth={3} />
      </line>

      {/* Moving Kinematic Ball */}
      <mesh ref={ballRef} position={[-6, 0.4, 0]}>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial
          color="#06b6d4"
          emissive="#0891b2"
          emissiveIntensity={0.6}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Grid Floor */}
      <gridHelper args={[24, 24, '#334155', '#1e293b']} position={[0, -0.2, 0]} />
      <OrbitControls maxPolarAngle={Math.PI / 2 + 0.1} />
    </>
  );
}

export default function MotionLab() {
  const [initialVelocity, setInitialVelocity] = useState(2);
  const [acceleration, setAcceleration] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const [metrics, setMetrics] = useState({ distance: 0, velocity: 2, time: 0 });

  const handleUpdate = (pos: number, vel: number, t: number) => {
    setMetrics({ distance: pos, velocity: vel, time: t });
  };

  const resetSimulation = () => {
    setIsPlaying(false);
    setResetSignal((prev) => prev + 1);
    setMetrics({ distance: 0, velocity: initialVelocity, time: 0 });
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition"
          >
            ← Labs Hub
          </Link>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            🚀 1D Kinematics & Acceleration 3D Lab
          </h1>
        </div>
        <div className="flex gap-3 font-mono text-sm">
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-cyan-300 border border-cyan-900/50">
            t = {metrics.time.toFixed(2)} s
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-emerald-300 border border-emerald-900/50">
            v = {metrics.velocity.toFixed(2)} m/s
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-indigo-300 border border-indigo-900/50">
            s = {metrics.distance.toFixed(2)} m
          </span>
        </div>
      </div>

      {/* Simulation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden">
          <Canvas camera={{ position: [0, 4, 11], fov: 45 }}>
            <MotionSimulation
              initialVelocity={initialVelocity}
              acceleration={acceleration}
              isPlaying={isPlaying}
              resetSignal={resetSignal}
              onUpdateReadout={handleUpdate}
            />
          </Canvas>

          {/* Action Overlay */}
          <div className="absolute top-4 left-4 flex gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`px-4 py-2 rounded-xl text-sm font-bold shadow-lg transition flex items-center gap-2 ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isPlaying ? '⏸ Pause' : '▶ Start Run'}
            </button>
            <button
              onClick={resetSimulation}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition"
            >
              ↺ Reset
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">
              Motion Variables
            </h2>

            {/* Initial Velocity */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Initial Velocity (u)</span>
                <span className="font-mono text-cyan-400 font-bold">{initialVelocity} m/s</span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="0.5"
                value={initialVelocity}
                disabled={isPlaying}
                onChange={(e) => {
                  setInitialVelocity(Number(e.target.value));
                  resetSimulation();
                }}
                className="w-full accent-cyan-500 cursor-pointer disabled:opacity-50"
              />
            </div>

            {/* Acceleration */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Acceleration (a)</span>
                <span className="font-mono text-indigo-400 font-bold">{acceleration} m/s²</span>
              </div>
              <input
                type="range"
                min="-2"
                max="4"
                step="0.5"
                value={acceleration}
                disabled={isPlaying}
                onChange={(e) => {
                  setAcceleration(Number(e.target.value));
                  resetSimulation();
                }}
                className="w-full accent-indigo-500 cursor-pointer disabled:opacity-50"
              />
            </div>

            {/* Kinematic Equations */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Active Equations of Motion
              </h3>
              <p className="font-mono text-xs text-slate-300">
                1. v = u + at
              </p>
              <p className="font-mono text-xs text-slate-300">
                2. s = ut + ½ at²
              </p>
              <p className="font-mono text-xs text-slate-300">
                3. v² = u² + 2as
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            Set initial variables, then press <strong>Start Run</strong> to view position tracing in real time.
          </div>
        </div>
      </div>
    </div>
  );
}
