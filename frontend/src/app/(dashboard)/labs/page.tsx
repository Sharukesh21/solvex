'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function LabsHub() {
  const [selectedClassFilter, setSelectedClassFilter] = useState<number | null>(null);

  const labs = [
    {
      id: 'measurement',
      name: 'Precision Vernier & Screw Gauge',
      class: 8,
      classLabel: 'Class 6–8',
      badge: 'Instruments',
      description: 'Zero error correction, main scale coincidence, and least count calibration for calipers and screw gauges.',
      gradient: 'from-sky-500 via-blue-600 to-indigo-600',
      icon: '📏',
    },
    {
      id: 'pendulum',
      name: 'Simple Pendulum & Gravity (g)',
      class: 9,
      classLabel: 'Class 9',
      badge: 'Gravitation',
      description: 'Damped harmonic oscillations T = 2π√(L/g). Test lunar, terrestrial, and jovian gravitational acceleration.',
      gradient: 'from-blue-600 via-indigo-600 to-cyan-500',
      icon: '⏱️',
    },
    {
      id: 'motion',
      name: 'Kinematics & Acceleration Run',
      class: 9,
      classLabel: 'Class 9',
      badge: 'Mechanics',
      description: 'Dynamic 3D particle kinematics with real-time velocity vectors, acceleration ramps, and distance-time curves.',
      gradient: 'from-cyan-600 via-teal-600 to-blue-500',
      icon: '🚀',
    },
    {
      id: 'electricity',
      name: 'Circuit Board & Ohm’s Law',
      class: 10,
      classLabel: 'Class 10',
      badge: 'Electrodynamics',
      description: 'Simulate drifting electron streams, variable resistance with thermal glow, ammeter readouts, and circuit load.',
      gradient: 'from-amber-500 via-orange-600 to-yellow-400',
      icon: '⚡',
    },
    {
      id: 'projectile',
      name: '3D Projectile & Ballistics',
      class: 11,
      classLabel: 'Class 11',
      badge: 'Kinematics',
      description: 'Launch cannonball simulation with parabolic flight path arcs, apex height, and angle adjustments.',
      gradient: 'from-rose-600 via-red-600 to-pink-500',
      icon: '🎯',
    },
    {
      id: 'waves',
      name: 'Wave Superposition & Optics',
      class: 11,
      classLabel: 'Class 11/12',
      badge: 'Wave Optics',
      description: 'Real-time 3D vertex mesh wave synthesizer demonstrating constructive antinodes and destructive interference nodes.',
      gradient: 'from-teal-600 via-emerald-600 to-cyan-500',
      icon: '🌊',
    },
    {
      id: 'electrostatics',
      name: 'Coulomb & Electric Field Lines',
      class: 12,
      classLabel: 'Class 12',
      badge: 'Electromagnetism',
      description: 'Dual charge interaction with dynamic 3D electric field tubes, Coulomb force vectors, and polarity toggles.',
      gradient: 'from-purple-600 via-violet-600 to-indigo-500',
      icon: '⚛️',
    },
    {
      id: 'metre-bridge',
      name: 'Metre Bridge & Specific Resistance',
      class: 12,
      classLabel: 'Class 12',
      badge: 'Wheatstone',
      description: 'Slide knife-edge jockey along 100 cm constantan wire to achieve galvanometer null deflection and calculate X.',
      gradient: 'from-rose-500 via-purple-600 to-amber-600',
      icon: '🎛️',
    },
  ];

  const filteredLabs = selectedClassFilter
    ? labs.filter((l) => l.class === selectedClassFilter || (selectedClassFilter <= 8 && l.class === 8))
    : labs;

  return (
    <div className="space-y-8 max-w-7xl mx-auto p-4 md:p-6">
      {/* Hero Header */}
      <div className="relative rounded-3xl overflow-hidden liquid-glass p-8 md:p-12 border border-white/10 shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-semibold tracking-wide uppercase">
            <span>🔬 WebGL Hardware-Accelerated Simulation Engine</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">
            PhysicsAI Virtual Laboratories (Classes 6–12)
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Real-time interactive experiments for every standard. Inspect harmonic motion, electric circuits, 
            precision measurement tools, wave interference, and Wheatstone null balances.
          </p>

          {/* Class Filter Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-slate-400 mr-1">Filter by Class:</span>
            <button
              onClick={() => setSelectedClassFilter(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedClassFilter === null
                  ? 'liquid-glass-button text-white shadow-md'
                  : 'bg-white/5 hover:bg-white/10 text-slate-400'
              }`}
            >
              All Labs
            </button>
            {[6, 8, 9, 10, 11, 12].map((c) => (
              <button
                key={c}
                onClick={() => setSelectedClassFilter(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedClassFilter === c
                    ? 'liquid-glass-button text-white shadow-md'
                    : 'bg-white/5 hover:bg-white/10 text-slate-400'
                }`}
              >
                Class {c === 6 || c === 8 ? '6–8' : c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Labs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLabs.map((lab) => (
          <Link key={lab.id} href={`/labs/${lab.id}`} className="group block focus:outline-none">
            <div className="h-full flex flex-col justify-between rounded-3xl liquid-glass-card p-6 border border-white/10 hover:border-indigo-400/50 transition-all duration-300 hover:-translate-y-1.5 shadow-xl">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${lab.gradient} flex items-center justify-center text-2xl shadow-lg shadow-indigo-950/60 group-hover:scale-110 transition-transform`}>
                    {lab.icon}
                  </div>
                  <div className="flex gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-white/5 text-slate-300 border border-white/10">
                      {lab.classLabel}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-400/20">
                      {lab.badge}
                    </span>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {lab.name}
                </h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  {lab.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 group-hover:text-cyan-400 transition-colors">
                  Launch 3D Lab →
                </span>
                <span className="text-slate-500 group-hover:translate-x-1 transition-transform">
                  🧪
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
