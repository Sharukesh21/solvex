'use client';

import { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

function ProjectileSimulation({
  angleDeg,
  velocity,
  gravity,
  isLaunched,
  onUpdateMetrics,
}: {
  angleDeg: number;
  velocity: number;
  gravity: number;
  isLaunched: boolean;
  onUpdateMetrics: (time: number, x: number, y: number) => void;
}) {
  const ballRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  const rad = (angleDeg * Math.PI) / 180;
  const vx = velocity * Math.cos(rad);
  const vy = velocity * Math.sin(rad);

  // Parabolic trajectory path line
  const trajectoryPoints = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const totalTime = (2 * vy) / gravity;
    const steps = 60;

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * totalTime;
      const x = -7 + vx * t;
      const y = vy * t - 0.5 * gravity * t * t;
      if (y >= 0) {
        points.push(new THREE.Vector3(x, y + 0.2, 0));
      }
    }
    return points;
  }, [vx, vy, gravity]);

  const curve = useMemo(() => {
    if (trajectoryPoints.length > 1) {
      return new THREE.CatmullRomCurve3(trajectoryPoints);
    }
    return null;
  }, [trajectoryPoints]);

  useFrame((_, delta) => {
    if (!ballRef.current) return;

    if (isLaunched) {
      timeRef.current += delta * 1.5;
      const t = timeRef.current;
      const x = -7 + vx * t;
      const y = vy * t - 0.5 * gravity * t * t;

      if (y >= 0) {
        ballRef.current.position.set(x, y + 0.3, 0);
        onUpdateMetrics(t, vx * t, y);
      } else {
        ballRef.current.position.set(x, 0.3, 0);
      }
    } else {
      timeRef.current = 0;
      ballRef.current.position.set(-7, 0.3, 0);
      onUpdateMetrics(0, 0, 0);
    }
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 8]} intensity={1.5} />
      <pointLight position={[0, 6, 4]} intensity={0.8} />

      {/* Trajectory Arc Tube */}
      {curve && (
        <mesh>
          <tubeGeometry args={[curve, 64, 0.05, 8, false]} />
          <meshStandardMaterial
            color="#f43f5e"
            emissive="#be123c"
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>
      )}

      {/* Cannon Base & Barrel */}
      <group position={[-7, 0.4, 0]}>
        {/* Swivel Base */}
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.5, 0.6, 0.4, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Barrel pivoting to angle */}
        <group rotation={[0, 0, rad]}>
          <mesh position={[0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.25, 1.2, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* The Cannonball */}
      <mesh ref={ballRef} position={[-7, 0.3, 0]}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#d97706"
          emissiveIntensity={0.6}
          roughness={0.1}
          metalness={0.9}
        />
      </mesh>

      {/* Target Ring Marker */}
      <group position={[-7 + (vx * 2 * vy) / gravity, 0.05, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.6, 32]} />
          <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
        </mesh>
        <Text position={[0, 0.6, 0]} color="#38bdf8" fontSize={0.25}>
          Impact Zone
        </Text>
      </group>

      {/* Launch Ground */}
      <gridHelper args={[30, 30, '#475569', '#1e293b']} position={[0, 0, 0]} />
      <OrbitControls maxPolarAngle={Math.PI / 2 + 0.05} />
    </>
  );
}

export default function ProjectileLab() {
  const [angle, setAngle] = useState(45);
  const [velocity, setVelocity] = useState(14);
  const [gravity, setGravity] = useState(9.8);
  const [isLaunched, setIsLaunched] = useState(false);

  const [liveReadout, setLiveReadout] = useState({ time: 0, x: 0, y: 0 });

  // Theoretical physics values
  const theoretical = useMemo(() => {
    const rad = (angle * Math.PI) / 180;
    const vx = velocity * Math.cos(rad);
    const vy = velocity * Math.sin(rad);
    const timeOfFlight = (2 * vy) / gravity;
    const maxHeight = (vy * vy) / (2 * gravity);
    const range = (velocity * velocity * Math.sin(2 * rad)) / gravity;

    return { timeOfFlight, maxHeight, range };
  }, [angle, velocity, gravity]);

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
            🎯 3D Projectile Trajectory & Ballistics Lab
          </h1>
        </div>
        <div className="flex gap-3 font-mono text-sm">
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-pink-300 border border-pink-900/50">
            H_max = {theoretical.maxHeight.toFixed(2)} m
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-cyan-300 border border-cyan-900/50">
            Range = {theoretical.range.toFixed(2)} m
          </span>
          <span className="px-3 py-1 rounded-lg bg-slate-800 text-emerald-300 border border-emerald-900/50">
            T_flight = {theoretical.timeOfFlight.toFixed(2)} s
          </span>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-210px)]">
        {/* 3D Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden">
          <Canvas camera={{ position: [0, 6, 15], fov: 45 }}>
            <ProjectileSimulation
              angleDeg={angle}
              velocity={velocity}
              gravity={gravity}
              isLaunched={isLaunched}
              onUpdateMetrics={(t, x, y) => setLiveReadout({ time: t, x, y })}
            />
          </Canvas>

          {/* Launch Controls Overlay */}
          <div className="absolute top-4 left-4 flex gap-2">
            <button
              onClick={() => setIsLaunched(true)}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold shadow-lg shadow-rose-600/30 transition flex items-center gap-2"
            >
              🚀 Fire Cannon!
            </button>
            <button
              onClick={() => setIsLaunched(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition"
            >
              ↺ Reset Aim
            </button>
          </div>

          <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md border border-slate-800 p-2.5 rounded-xl text-xs font-mono text-slate-300">
            Flight: {liveReadout.time.toFixed(2)}s | Altitude: {liveReadout.y.toFixed(2)}m | Distance: {liveReadout.x.toFixed(2)}m
          </div>
        </div>

        {/* Right Controls Panel */}
        <div className="space-y-4 flex flex-col justify-between overflow-y-auto bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">
              Launch Configuration
            </h2>

            {/* Launch Angle Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Elevation Angle (θ)</span>
                <span className="font-mono text-pink-400 font-bold">{angle}°</span>
              </div>
              <input
                type="range"
                min="5"
                max="85"
                step="1"
                value={angle}
                disabled={isLaunched}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full accent-pink-500 cursor-pointer disabled:opacity-50"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>5° (Flat)</span>
                <span>45° (Max Range)</span>
                <span>85° (Mortar)</span>
              </div>
            </div>

            {/* Initial Muzzle Velocity */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">Muzzle Velocity (u)</span>
                <span className="font-mono text-cyan-400 font-bold">{velocity} m/s</span>
              </div>
              <input
                type="range"
                min="5"
                max="25"
                step="1"
                value={velocity}
                disabled={isLaunched}
                onChange={(e) => setVelocity(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer disabled:opacity-50"
              />
            </div>

            {/* Gravity Selection */}
            <div className="space-y-2">
              <span className="text-sm text-slate-300 font-medium block">Environment Gravity</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Moon (1.6)', val: 1.6 },
                  { label: 'Earth (9.8)', val: 9.8 },
                  { label: 'Jupiter (24)', val: 24.8 },
                ].map((g) => (
                  <button
                    key={g.label}
                    onClick={() => setGravity(g.val)}
                    disabled={isLaunched}
                    className={`p-2 text-xs font-semibold rounded-lg border transition ${
                      gravity === g.val
                        ? 'bg-rose-600/30 border-rose-500 text-rose-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Formula Reference */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-xs text-slate-300">
              <p className="text-indigo-400 font-bold uppercase tracking-wider font-sans">
                Ballistics Physics:
              </p>
              <p>R = (u² sin 2θ) / g</p>
              <p>H = (u² sin² θ) / 2g</p>
              <p>T = (2u sin θ) / g</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            Rotate the 3D scene freely to inspect parabolic height from any altitude or perspective.
          </div>
        </div>
      </div>
    </div>
  );
}
