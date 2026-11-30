'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Activity, Zap, Atom } from 'lucide-react';
import { CurvedCarousel } from '@/components/labs/CurvedCarousel';

/* ─── Lab-specific SVG preview illustrations ─────────────────────────── */
function PendulumPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      <line x1="100" y1="10" x2="100" y2="20" stroke={accent} strokeWidth="2" />
      <line x1="100" y1="20" x2="68" y2="90" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
      <line x1="100" y1="20" x2="130" y2="88" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="68" cy="94" r="10" fill={accent} opacity="0.9" />
      <circle cx="130" cy="92" r="10" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      <path d="M 60 20 A 45 45 0 0 1 140 20" stroke={accent} strokeWidth="1" fill="none" strokeDasharray="2 2" opacity="0.5" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">T = 2π√(L/g)</text>
    </svg>
  );
}

function ProjectilePreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      <path d="M 15 100 Q 90 20 185 60" stroke={accent} strokeWidth="2" fill="none" />
      <path d="M 15 100 Q 90 5 185 60" stroke="#94a3b8" strokeWidth="1" fill="none" strokeDasharray="3 2" />
      <circle cx="15" cy="100" r="5" fill={accent} />
      <circle cx="185" cy="60" r="5" fill={accent} opacity="0.7" />
      {[0.2,0.4,0.6,0.8].map((t, i) => {
        const x = 15 + t * 170;
        const y = 100 - 80 * Math.sin(Math.PI * t) * (1 - t * 0.3);
        return <circle key={i} cx={x} cy={y} r="2.5" fill={accent} opacity={0.4 + t * 0.3} />;
      })}
      <line x1="15" y1="100" x2="195" y2="100" stroke="#1e293b" strokeWidth="1.5" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">F_d = ½ρC_dAv²</text>
    </svg>
  );
}

function WavePreview({ accent }: { accent: string }) {
  const pts1 = Array.from({ length: 50 }, (_, i) => {
    const x = 10 + i * 3.6;
    const y = 55 + 20 * Math.sin((i / 50) * 2 * Math.PI * 2);
    return `${x},${y}`;
  }).join(' ');
  const pts2 = Array.from({ length: 50 }, (_, i) => {
    const x = 10 + i * 3.6;
    const y = 55 + 20 * Math.sin((i / 50) * 2 * Math.PI * 2 + Math.PI);
    return `${x},${y}`;
  }).join(' ');
  const ptsSum = Array.from({ length: 50 }, (_, i) => {
    const x = 10 + i * 3.6;
    const y = 55 + 20 * Math.sin((i / 50) * 2 * Math.PI * 2) + 20 * Math.sin((i / 50) * 2 * Math.PI * 2 + Math.PI);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      <polyline points={pts1} stroke={accent} strokeWidth="1.5" fill="none" opacity="0.6" />
      <polyline points={pts2} stroke="#a855f7" strokeWidth="1.5" fill="none" opacity="0.6" />
      <polyline points={ptsSum} stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.9" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">y = A₁sin(kx−ωt) + A₂sin(kx+ωt)</text>
    </svg>
  );
}

function ElectricityPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Circuit path */}
      <rect x="20" y="30" width="160" height="60" rx="4" stroke={accent} strokeWidth="1.5" fill="none" />
      {/* Battery */}
      <line x1="20" y1="30" x2="20" y2="50" stroke={accent} strokeWidth="2.5" />
      <line x1="15" y1="50" x2="25" y2="50" stroke={accent} strokeWidth="2" />
      <line x1="17" y1="55" x2="23" y2="55" stroke={accent} strokeWidth="1" />
      <line x1="20" y1="55" x2="20" y2="90" stroke={accent} strokeWidth="1.5" />
      {/* Resistor symbol */}
      <polyline points="70,30 76,22 82,38 88,22 94,38 100,22 106,38 112,22 118,38 124,30" stroke={accent} strokeWidth="1.5" fill="none" />
      {/* Ammeter */}
      <circle cx="160" cy="60" r="12" stroke="#94a3b8" strokeWidth="1.2" fill="#0a101f" />
      <text x="160" y="64" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">A</text>
      {/* Electrons */}
      {[0.1,0.3,0.5,0.7,0.9].map((t, i) => (
        <circle key={i} cx={20 + t * 160} cy={30} r="2" fill={accent} opacity="0.8" />
      ))}
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">V = I·R  |  P = I²R</text>
    </svg>
  );
}

function ElectrostaticsPreview({ accent }: { accent: string }) {
  const charges = [{ x: 65, y: 60, sign: '+' }, { x: 135, y: 60, sign: '−' }];
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Field lines from + to − */}
      {[-30,-15,0,15,30].map((offset, i) => (
        <path key={i} d={`M 65 ${60 + offset} Q 100 ${60 + offset * 1.5} 135 ${60 + offset}`}
          stroke={accent} strokeWidth="1" fill="none" opacity={0.5 + i * 0.1}
          markerEnd="url(#arr)" />
      ))}
      <defs>
        <marker id="arr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={accent} />
        </marker>
      </defs>
      {charges.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r="12" fill={i === 0 ? accent : '#ef4444'} opacity="0.9" />
          <text x={c.x} y={c.y + 4} textAnchor="middle" fill="white" fontSize="13" fontWeight="bold">{c.sign}</text>
        </g>
      ))}
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">F = kq₁q₂/r²</text>
    </svg>
  );
}

function MotionPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      <rect x="10" y="70" width="180" height="6" rx="2" fill="#1e293b" />
      <rect x="30" y="52" width="45" height="22" rx="3" fill={accent} opacity="0.85" />
      {/* wheels */}
      <circle cx="40" cy="76" r="6" fill="#334155" stroke={accent} strokeWidth="1.5" />
      <circle cx="65" cy="76" r="6" fill="#334155" stroke={accent} strokeWidth="1.5" />
      {/* velocity arrow */}
      <line x1="75" y1="62" x2="115" y2="62" stroke={accent} strokeWidth="2" markerEnd="url(#varr)" />
      <defs>
        <marker id="varr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={accent} />
        </marker>
      </defs>
      {/* photogates */}
      <line x1="90" y1="55" x2="90" y2="76" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="2 2" />
      <line x1="130" y1="55" x2="130" y2="76" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="2 2" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">v² = u² + 2as</text>
    </svg>
  );
}

function MeasurementPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Main scale body */}
      <rect x="20" y="48" width="160" height="22" rx="3" fill="#0f172a" stroke={accent} strokeWidth="1.5" />
      {/* Scale ticks */}
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={i} x1={25 + i * 10} y1="48" x2={25 + i * 10} y2={i % 5 === 0 ? 42 : 45}
          stroke={accent} strokeWidth={i % 5 === 0 ? 1.5 : 1} opacity="0.8" />
      ))}
      {/* Vernier jaw */}
      <rect x="60" y="44" width="40" height="30" rx="2" fill="#1e3a4a" stroke={accent} strokeWidth="1.5" />
      {/* Vernier ticks */}
      {Array.from({ length: 10 }).map((_, i) => (
        <line key={i} x1={62 + i * 3.8} y1="44" x2={62 + i * 3.8} y2="41"
          stroke="#38bdf8" strokeWidth="1" opacity="0.6" />
      ))}
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">LC = 1 MSD − 1 VSD</text>
    </svg>
  );
}

function BuoyancyPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Container */}
      <rect x="50" y="25" width="100" height="80" rx="4" stroke="#334155" strokeWidth="1.5" fill="none" />
      {/* Water */}
      <rect x="51" y="65" width="98" height="39" rx="2" fill={accent} opacity="0.18" />
      <line x1="51" y1="65" x2="149" y2="65" stroke={accent} strokeWidth="1.5" opacity="0.6" />
      {/* Object partially submerged */}
      <rect x="80" y="55" width="40" height="40" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
      {/* Buoyancy arrow */}
      <line x1="100" y1="55" x2="100" y2="35" stroke={accent} strokeWidth="2.5" markerEnd="url(#barr)" />
      {/* Weight arrow */}
      <line x1="100" y1="95" x2="100" y2="110" stroke="#ef4444" strokeWidth="2" markerEnd="url(#warr)" />
      <defs>
        <marker id="barr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={accent} />
        </marker>
        <marker id="warr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#ef4444" />
        </marker>
      </defs>
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">F_b = ρ·V·g</text>
    </svg>
  );
}

function FrictionPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Inclined plane */}
      <polygon points="20,100 180,100 180,40" fill="#1e293b" stroke={accent} strokeWidth="1.5" />
      {/* Block */}
      <rect x="110" y="58" width="30" height="22" rx="2" fill="#334155" stroke={accent} strokeWidth="1.5"
        transform="rotate(-20, 125, 69)" />
      {/* Force arrows */}
      <line x1="125" y1="55" x2="125" y2="35" stroke="#ef4444" strokeWidth="2" />
      <line x1="125" y1="69" x2="145" y2="62" stroke={accent} strokeWidth="2" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">f_s = μ_s·N</text>
    </svg>
  );
}

function ReflectionPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Mirror */}
      <line x1="100" y1="10" x2="100" y2="100" stroke={accent} strokeWidth="3" />
      {/* Hatching on mirror */}
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1="100" y1={15 + i * 11} x2="108" y2={22 + i * 11}
          stroke={accent} strokeWidth="1" opacity="0.4" />
      ))}
      {/* Normal */}
      <line x1="100" y1="55" x2="140" y2="55" stroke="#334155" strokeWidth="1" strokeDasharray="3 2" />
      {/* Incident ray */}
      <line x1="40" y1="20" x2="100" y2="55" stroke="#f59e0b" strokeWidth="2" />
      {/* Reflected ray */}
      <line x1="100" y1="55" x2="40" y2="90" stroke={accent} strokeWidth="2" />
      {/* Angle arcs */}
      <path d="M 115 55 A 15 15 0 0 0 108 44" stroke="#f59e0b" strokeWidth="1" fill="none" />
      <path d="M 115 55 A 15 15 0 0 1 108 66" stroke={accent} strokeWidth="1" fill="none" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">∠i = ∠r</text>
    </svg>
  );
}

function RefractionPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Interface */}
      <rect x="10" y="60" width="180" height="55" rx="2" fill={accent} opacity="0.1" />
      <line x1="10" y1="60" x2="190" y2="60" stroke={accent} strokeWidth="1.5" />
      {/* Normal */}
      <line x1="100" y1="10" x2="100" y2="110" stroke="#334155" strokeWidth="1" strokeDasharray="3 2" />
      {/* Incident ray */}
      <line x1="45" y1="10" x2="100" y2="60" stroke="#f59e0b" strokeWidth="2.5" />
      {/* Refracted ray */}
      <line x1="100" y1="60" x2="140" y2="110" stroke={accent} strokeWidth="2.5" />
      {/* Angle arcs */}
      <path d="M 100 25 A 18 18 0 0 0 85 38" stroke="#f59e0b" strokeWidth="1" fill="none" />
      <path d="M 100 75 A 18 18 0 0 1 112 68" stroke={accent} strokeWidth="1" fill="none" />
      <text x="52" y="58" fill="#f59e0b" fontSize="9" fontFamily="monospace">θ₁</text>
      <text x="108" y="82" fill={accent} fontSize="9" fontFamily="monospace">θ₂</text>
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">n₁·sinθ₁ = n₂·sinθ₂</text>
    </svg>
  );
}

function SoundPreview({ accent }: { accent: string }) {
  const osc = Array.from({ length: 60 }, (_, i) => {
    const x = 10 + i * 3;
    const y = 55 + 20 * Math.sin((i / 60) * 4 * Math.PI) * Math.exp(-i * 0.01);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Oscilloscope screen */}
      <rect x="10" y="20" width="180" height="80" rx="6" fill="#000d1a" stroke={accent} strokeWidth="1.5" />
      <line x1="10" y1="60" x2="190" y2="60" stroke="#1e293b" strokeWidth="1" />
      {/* Grid lines */}
      {[30,50,70,90,110,130,150,170].map(x => (
        <line key={x} x1={x} y1="20" x2={x} y2="100" stroke="#1e293b" strokeWidth="0.5" />
      ))}
      <polyline points={osc} stroke={accent} strokeWidth="1.8" fill="none" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">λ = v / f</text>
    </svg>
  );
}

function HeatTransferPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Rod */}
      <defs>
        <linearGradient id="heatGrad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="40%" stopColor={accent} />
          <stop offset="100%" stopColor="#1e3a4a" />
        </linearGradient>
      </defs>
      <rect x="20" y="48" width="160" height="24" rx="4" fill="url(#heatGrad)" />
      {/* Temperature markers */}
      {[0,0.25,0.5,0.75,1].map((t, i) => {
        const x = 20 + t * 160;
        const temp = Math.round(900 - t * 700);
        return (
          <g key={i}>
            <line x1={x} y1="44" x2={x} y2="48" stroke="#94a3b8" strokeWidth="1" />
            <text x={x} y="40" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">{temp}K</text>
          </g>
        );
      })}
      {/* Flame */}
      <text x="20" y="85" textAnchor="middle" fontSize="18">🔥</text>
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">∂T/∂t = α·∂²T/∂x²</text>
    </svg>
  );
}

function SpringSHMPreview({ accent }: { accent: string }) {
  const springPts = Array.from({ length: 20 }, (_, i) => {
    const x = 20 + i * 8;
    const y = 60 + (i % 2 === 0 ? -12 : 12);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Wall */}
      <rect x="10" y="30" width="8" height="60" fill={accent} opacity="0.6" />
      {/* Spring */}
      <polyline points={`18,60 ${springPts} 182,60`} stroke={accent} strokeWidth="2" fill="none" />
      {/* Mass */}
      <rect x="162" y="44" width="30" height="30" rx="4" fill="#1e293b" stroke={accent} strokeWidth="2" />
      <text x="177" y="64" textAnchor="middle" fill={accent} fontSize="11" fontFamily="monospace">m</text>
      {/* SHM arc */}
      <path d="M 177 44 Q 195 20 177 10" stroke="#94a3b8" strokeWidth="1" fill="none" strokeDasharray="2 2" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">ẍ + (k/m)x = 0</text>
    </svg>
  );
}

function CircularMotionPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      <circle cx="100" cy="60" r="45" stroke={accent} strokeWidth="1.5" fill="none" strokeDasharray="4 2" />
      <circle cx="100" cy="60" r="4" fill={accent} />
      {/* Orbiting ball */}
      <circle cx="145" cy="60" r="8" fill={accent} opacity="0.9" />
      {/* Tether */}
      <line x1="100" y1="60" x2="145" y2="60" stroke={accent} strokeWidth="1.5" />
      {/* Velocity arrow (tangential) */}
      <line x1="145" y1="60" x2="145" y2="30" stroke="#f59e0b" strokeWidth="2" />
      {/* Centripetal arrow */}
      <line x1="145" y1="60" x2="120" y2="60" stroke="#ef4444" strokeWidth="2" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">a_c = v²/r = ω²r</text>
    </svg>
  );
}

function CyclotronPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* D-shaped magnets */}
      <path d="M 100 20 A 50 50 0 0 1 100 100" stroke={accent} strokeWidth="2" fill="#0f172a" strokeDasharray="none" />
      <path d="M 100 20 A 50 50 0 0 0 100 100" stroke="#a855f7" strokeWidth="2" fill="#0f172a" />
      <line x1="100" y1="20" x2="100" y2="100" stroke="#334155" strokeWidth="2" />
      {/* Spiral particle path */}
      {[8,16,24,32,40].map((r, i) => (
        <path key={i} d={`M 100 60 m ${i%2===0?r:0} 0 A ${r} ${r} 0 0 ${i%2===0?1:0} 100 ${60 + (i%2===0?0:0)}`}
          stroke={i%2===0?accent:'#a855f7'} strokeWidth="1.2" fill="none" opacity={0.4+i*0.12} />
      ))}
      <circle cx="140" cy="60" r="4" fill={accent} />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">f_c = qB / 2πm</text>
    </svg>
  );
}

function PhotoelectricPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Phototube */}
      <ellipse cx="130" cy="60" rx="45" ry="40" fill="#000d1a" stroke={accent} strokeWidth="1.5" />
      {/* Cathode plate */}
      <rect x="90" y="40" width="8" height="40" rx="2" fill={accent} opacity="0.8" />
      {/* Photons */}
      {[20,35,50].map((y, i) => (
        <g key={i}>
          <line x1="10" y1={y+5} x2="88" y2={y+5} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 2" />
          <circle cx={10 + i*20} cy={y+5} r="3" fill="#f59e0b" opacity={0.9-i*0.2} />
        </g>
      ))}
      {/* Electrons ejecting */}
      {[48,55,62,70].map((y, i) => (
        <circle key={i} cx={110 + i * 8} cy={y} r="2.5" fill="#38bdf8" opacity="0.8" />
      ))}
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">KE = hf − φ</text>
    </svg>
  );
}

function MagneticFieldPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Solenoid coils */}
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse key={i} cx={30 + i * 20} cy={60} rx="8" ry="20"
          stroke={accent} strokeWidth="1.5" fill="none" opacity={0.7} />
      ))}
      {/* Horizontal wire */}
      <line x1="20" y1="60" x2="180" y2="60" stroke={accent} strokeWidth="1.5" />
      {/* B-field arrows (axial) */}
      {[90,120,150].map((x, i) => (
        <line key={i} x1={x} y1="60" x2={x+20} y2="60" stroke="#f59e0b" strokeWidth="1.5"
          markerEnd="url(#mfarr)" opacity="0.8" />
      ))}
      <defs>
        <marker id="mfarr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
        </marker>
      </defs>
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">B = μ₀nI</text>
    </svg>
  );
}

function SphericalMirrorPreview({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" style={{ opacity: 0.85 }}>
      {/* Concave mirror arc */}
      <path d="M 160 20 A 70 70 0 0 0 160 100" stroke={accent} strokeWidth="3" fill="none" />
      {/* Optical axis */}
      <line x1="10" y1="60" x2="165" y2="60" stroke="#334155" strokeWidth="1" strokeDasharray="4 2" />
      {/* Focal point */}
      <circle cx="110" cy="60" r="3" fill={accent} />
      <text x="110" y="55" textAnchor="middle" fill={accent} fontSize="8" fontFamily="monospace">F</text>
      {/* Rays */}
      <line x1="30" y1="30" x2="160" y2="30" stroke="#f59e0b" strokeWidth="1.5" />
      <line x1="160" y1="30" x2="110" y2="60" stroke="#f59e0b" strokeWidth="1.5" />
      <line x1="30" y1="60" x2="160" y2="60" stroke={accent} strokeWidth="1" opacity="0.5" />
      <line x1="160" y1="60" x2="110" y2="60" stroke={accent} strokeWidth="1" opacity="0.5" />
      <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">1/f = 1/v + 1/u</text>
    </svg>
  );
}

/* Map of lab id → preview SVG component */
const previewMap: Record<string, React.FC<{ accent: string }>> = {
  'measurement':        MeasurementPreview,
  'buoyancy':           BuoyancyPreview,
  'motion-c6':          MotionPreview,
  'reflection-c6':      ReflectionPreview,
  'heat-transfer':      HeatTransferPreview,
  'reflection-c7':      ReflectionPreview,
  'pendulum-c7':        PendulumPreview,
  'magnetic-field-c7':  MagneticFieldPreview,
  'friction':           FrictionPreview,
  'sound':              SoundPreview,
  'buoyancy-c8':        BuoyancyPreview,
  'electricity-c8':     ElectricityPreview,
  'motion':             MotionPreview,
  'pendulum':           PendulumPreview,
  'buoyancy-c9':        BuoyancyPreview,
  'sound-c9':           SoundPreview,
  'electricity':        ElectricityPreview,
  'refraction':         RefractionPreview,
  'spherical-mirrors-c10': SphericalMirrorPreview,
  'magnetic-field':     MagneticFieldPreview,
  'projectile':         ProjectilePreview,
  'waves':              WavePreview,
  'spring-shm':         SpringSHMPreview,
  'circular-motion':    CircularMotionPreview,
  'electrostatics':     ElectrostaticsPreview,
  'cyclotron':          CyclotronPreview,
  'photoelectric':      PhotoelectricPreview,
  'metre-bridge':       ElectricityPreview,
};

/* ─── Showcase Card Component ───────────────────────────────────────── */
interface Lab {
  id: string;
  classNum: number;
  academicLevel: string;
  name: string;
  badge: string;
  description: string;
  route: string;
  status: string;
  accentColor: string;
  metric: string;
  coverImage?: string;
  videoClip?: string;
}

function ShowcaseCard({ lab }: { lab: Lab; index: number }) {
  const PreviewSVG = previewMap[lab.id] ?? PendulumPreview;

  // Rotate through pastel clay tints for card backgrounds
  const tints = [
    'var(--dp-color-surface)',
    'var(--dp-color-surface-support)',
    'var(--dp-color-surface-compare)',
    'var(--dp-color-surface-warm)',
    'var(--dp-color-surface-cool)',
  ];
  const tintBg = tints[lab.classNum % tints.length];

  return (
    <Link
      href={lab.route}
      className="group relative flex flex-col overflow-hidden transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
      style={{
        borderRadius: 'var(--dp-radius-surface)',
        background: 'var(--dp-color-surface)',
        boxShadow:
          '0 8px 32px -4px rgba(56,49,57,0.14), inset 2px 2px 6px rgba(255,255,255,0.70), inset -2px -2px 6px rgba(56,49,57,0.10)',
        color: 'var(--dp-color-ink)',
        transition: 'transform var(--dp-motion-interaction) ease, box-shadow var(--dp-motion-interaction) ease',
        fontFamily: 'var(--dp-typography-face)',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)';
        (e.currentTarget as HTMLElement).style.boxShadow =
          '0 16px 48px -8px rgba(56,49,57,0.20), inset 2px 2px 6px rgba(255,255,255,0.70), inset -2px -2px 6px rgba(56,49,57,0.10)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.transform = '';
        (e.currentTarget as HTMLElement).style.boxShadow =
          '0 8px 32px -4px rgba(56,49,57,0.14), inset 2px 2px 6px rgba(255,255,255,0.70), inset -2px -2px 6px rgba(56,49,57,0.10)';
      }}
    >
      {/* ── TOP: Preview zone (keeps dark sci-fi aesthetic for the 3-D SVG) */}
      <div
        className="relative h-44 overflow-hidden flex items-center justify-center"
        style={{ background: '#0d1117', borderRadius: 'var(--dp-radius-surface) var(--dp-radius-surface) 0 0' }}
      >
        {/* Class badge */}
        <div
          className="absolute top-3.5 left-3.5 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase"
          style={{
            borderRadius: 'var(--dp-radius-control)',
            background: tintBg,
            color: 'var(--dp-color-ink)',
            boxShadow: '0 2px 8px -2px rgba(56,49,57,0.16)',
          }}
        >
          Class {lab.classNum}
        </div>

        {/* Status badge */}
        <div
          className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold"
          style={{
            borderRadius: 'var(--dp-radius-control)',
            background: 'var(--dp-color-surface-support)',
            color: 'var(--dp-color-ink)',
            boxShadow: '0 2px 8px -2px rgba(56,49,57,0.14)',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#22c55e' }} />
          {lab.status}
        </div>

        {/* SVG preview — keeps its own dark colours */}
        <div className="relative w-full h-full px-5 pt-8 pb-3 flex items-center justify-center">
          <PreviewSVG accent={lab.accentColor} />
        </div>
      </div>

      {/* ── BOTTOM: Content section */}
      <div className="relative flex flex-col flex-1 p-5">
        {/* Domain badge */}
        <div className="mb-2.5">
          <span
            className="inline-block text-[10px] font-semibold tracking-widest uppercase px-2.5 py-1"
            style={{
              borderRadius: 'var(--dp-radius-control)',
              background: tintBg,
              color: 'var(--dp-color-ink)',
              boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.55), inset -1px -1px 2px rgba(56,49,57,0.07)',
            }}
          >
            {lab.badge}
          </span>
        </div>

        <h3
          className="text-base font-bold leading-snug mb-1"
          style={{ color: 'var(--dp-color-ink)' }}
        >
          {lab.name}
        </h3>
        <span
          className="text-[11px] mb-2.5 block"
          style={{ color: 'var(--dp-color-ink-secondary)', fontSize: 'var(--dp-typography-caption)' }}
        >
          {lab.academicLevel}
        </span>
        <p
          className="text-xs leading-relaxed line-clamp-2 flex-1"
          style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}
        >
          {lab.description}
        </p>

        {/* Footer */}
        <div
          className="flex items-center justify-between mt-4 pt-3.5"
          style={{ borderTop: '1px solid rgba(56,49,57,0.09)' }}
        >
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
            style={{ color: 'var(--dp-color-ink-secondary)' }}
          >
            <Activity className="w-3.5 h-3.5" style={{ color: 'var(--dp-color-ink)' }} />
            {lab.metric}
          </span>

          <span
            className="inline-flex items-center gap-1 text-xs font-bold tracking-wide"
            style={{ color: 'var(--dp-color-ink)' }}
          >
            ENTER LAB
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ─── Labs Hub Page ─────────────────────────────────────────────────── */
export default function LabsHub() {
  const [selectedClass, setSelectedClass] = useState<number | null>(null);

  const classesList = [
    { num: null, label: 'All Classes (6–12)' },
    { num: 6,    label: 'Class 6' },
    { num: 7,    label: 'Class 7' },
    { num: 8,    label: 'Class 8' },
    { num: 9,    label: 'Class 9' },
    { num: 10,   label: 'Class 10' },
    { num: 11,   label: 'Class 11' },
    { num: 12,   label: 'Class 12' },
  ];

  const labs: Lab[] = [
    // CLASS 6
    { id: 'measurement',       classNum: 6,  academicLevel: 'Class 6 Physics',  name: 'Precision Vernier & Screw Gauge',           badge: 'METROLOGY',           description: 'Zero-error calibration, main scale reading, vernier coincidence detection, and least count metrology.',                                      route: '/labs/measurement',           status: 'CALIBRATED', accentColor: '#a855f7', metric: '0.01 mm Resolution',    coverImage: '/img/1.png' },
    { id: 'buoyancy',          classNum: 6,  academicLevel: 'Class 6 Physics',  name: "Archimedes' Principle & Buoyancy",          badge: 'HYDROSTATICS',        description: 'Fluid displacement, density ratios, upward buoyant force equilibrium, and apparent weight loss.',                                             route: '/labs/buoyancy',              status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'Archimedes Solver',     coverImage: '/img/2.png' },
    { id: 'motion-c6',         classNum: 6,  academicLevel: 'Class 6 Physics',  name: 'Linear Speed & Distance Tracker',            badge: 'KINEMATICS',          description: 'Uniform motion, velocity calculation v = s / t, distance-time graphs, and metric speed sensors.',                                            route: '/labs/motion',                status: 'CALIBRATED', accentColor: '#38bdf8', metric: '1D Speed Sensor',       coverImage: '/img/3.png' },
    { id: 'reflection-c6',     classNum: 6,  academicLevel: 'Class 6 Physics',  name: 'Rectilinear Light & Mirror Reflection',       badge: 'OPTICS',              description: 'Straight-line light propagation, laws of reflection, and normal axis ray deviation.',                                                        route: '/labs/reflection',            status: 'CALIBRATED', accentColor: '#10b981', metric: 'Laser Ray Tracer',      coverImage: '/img/4.png' },
    // CLASS 7
    { id: 'heat-transfer',     classNum: 7,  academicLevel: 'Class 7 Physics',  name: 'Thermal Conduction & Fourier Heat Flow',      badge: 'THERMODYNAMICS',      description: 'Fourier thermal gradients across Copper, Aluminum, Iron, and Glass rods, and heat transfer rates.',                                          route: '/labs/heat-transfer',         status: 'CALIBRATED', accentColor: '#f97316', metric: 'Fourier Heat Engine',   coverImage: '/img/5.png' },
    { id: 'reflection-c7',     classNum: 7,  academicLevel: 'Class 7 Physics',  name: 'Laws of Reflection & Mirror Optics',          badge: 'OPTICS',              description: 'Incident vs reflected angles, glancing angles, ray deviation profiles, and front-surface mirror reflections.',                              route: '/labs/reflection-angular',    status: 'CALIBRATED', accentColor: '#a855f7', metric: 'Angular Beam Solver',   coverImage: '/img/6.png' },
    { id: 'pendulum-c7',       classNum: 7,  academicLevel: 'Class 7 Physics',  name: 'Periodic Motion & Time Measurement',          badge: 'OSCILLATIONS',        description: 'Simple pendulum oscillations, time period T and timekeeping principles.',                                                                   route: '/labs/pendulum-timekeeping',  status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'Time Period Solver',    coverImage: '/img/7.png' },
    { id: 'magnetic-field-c7', classNum: 7,  academicLevel: 'Class 7 Physics',  name: 'Electric Current Magnetic Effects',           badge: 'ELECTROMAGNETISM',    description: 'Magnetic needle deflection around current-carrying wires and basic electromagnet solenoid induction.',                                     route: '/labs/oersted-compass',       status: 'CALIBRATED', accentColor: '#eab308', metric: 'Biot-Savart Stream',    coverImage: '/img/8.png' },
    // CLASS 8
    { id: 'friction',          classNum: 8,  academicLevel: 'Class 8 Physics',  name: 'Static & Kinetic Friction Dynamics',          badge: 'FORCES',              description: 'Normal force attenuation, limiting static friction, kinetic friction, and critical angle of repose.',                                       route: '/labs/friction',              status: 'CALIBRATED', accentColor: '#f59e0b', metric: 'Coulomb Friction Solver', coverImage: '/img/9.png' },
    { id: 'sound',             classNum: 8,  academicLevel: 'Class 8 Physics',  name: 'Acoustic Waves & Oscilloscope',               badge: 'ACOUSTICS',           description: 'Wave pitch, loudness, harmonic overtone timbre, and sound speed in air.',                                                                      route: '/labs/sound',                 status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'Digital Oscilloscope',  coverImage: '/img/10.png' },
    { id: 'buoyancy-c8',       classNum: 8,  academicLevel: 'Class 8 Physics',  name: 'Liquid Pressure & Hydrostatic Depth',         badge: 'FLUID PRESSURE',      description: 'Fluid pressure, hydraulic equilibrium, and depth-dependent buoyant force Archimedes tests.',                                                 route: '/labs/hydrostatic-manometer', status: 'CALIBRATED', accentColor: '#38bdf8', metric: 'Hydrostatic Solver',    coverImage: '/img/11.png' },
    { id: 'electricity-c8',    classNum: 8,  academicLevel: 'Class 8 Physics',  name: 'Chemical & Heating Effects of Current',       badge: 'CIRCUITS',            description: 'Electric circuit loads, Joule heating power, and conductor conductivity characteristics.',                                                   route: '/labs/joule-heating',         status: 'CALIBRATED', accentColor: '#ef4444', metric: 'Joule Power Logger',    coverImage: '/img/12.png' },
    // CLASS 9
    { id: 'motion',            classNum: 9,  academicLevel: 'Class 9 Physics',  name: 'Air Track Kinematics & Velocity-Verlet',      badge: 'MECHANICS',           description: 'Equations of motion, photogate gates, and Verlet numerical integration.',                                                                      route: '/labs/motion',                status: 'CALIBRATED', accentColor: '#38bdf8', metric: 'Symplectic Verlet',     coverImage: '/img/13.png' },
    { id: 'pendulum',          classNum: 9,  academicLevel: 'Class 9 Physics',  name: 'Nonlinear Pendulum & Gravitation (g)',         badge: 'GRAVITATION',         description: 'RK4 nonlinear oscillations, string tension, zero-crossing period detector, and energy conservation.',                                      route: '/labs/pendulum',              status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'RK4 Integrator',        coverImage: '/img/14.png' },
    { id: 'buoyancy-c9',       classNum: 9,  academicLevel: 'Class 9 Physics',  name: "Archimedes' Principle & Specific Gravity",   badge: 'FLUID MECHANICS',     description: 'Relative density, buoyant force equilibrium, and floatation stability criteria.',                                                            route: '/labs/hydrometer-sg',         status: 'CALIBRATED', accentColor: '#10b981', metric: 'Apparent Weight Sensor', coverImage: '/img/15.png' },
    { id: 'sound-c9',          classNum: 9,  academicLevel: 'Class 9 Physics',  name: 'Sound Wave Propagation & Echoes',             badge: 'WAVE DYNAMICS',       description: 'Longitudinal compressions, sound reflection, and audible acoustic bands.',                                                                    route: '/labs/echo-propagation',      status: 'CALIBRATED', accentColor: '#a855f7', metric: 'Audio Wave Analyzer',   coverImage: '/img/16.png' },
    // CLASS 10
    { id: 'electricity',          classNum: 10, academicLevel: 'Class 10 Physics', name: "Metre Bridge & Ohm's Law Console",          badge: 'ELECTRODYNAMICS',     description: 'Wheatstone balance, wire resistivity, sliding jockey, and virtual multimeter readings.',                                                      route: '/labs/electricity',           status: 'CALIBRATED', accentColor: '#f59e0b', metric: 'MNA Circuit Solver',    coverImage: '/img/17.png' },
    { id: 'refraction',           classNum: 10, academicLevel: 'Class 10 Physics', name: "Snell's Law & Total Internal Reflection",  badge: 'GEOMETRIC OPTICS',     description: 'Refraction indices, critical angle, and optical boundary ray-tracing.',                                                                      route: '/labs/refraction',            status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'Snell Ray Tracer',      coverImage: '/img/18.png' },
    { id: 'spherical-mirrors-c10',classNum: 10, academicLevel: 'Class 10 Physics', name: 'Spherical Mirrors & Focal Optics',          badge: 'OPTICS',              description: 'Mirror formula, interactive 3D draggable candle, concave real/inverted and convex virtual image formation.',                                 route: '/labs/spherical-mirrors',     status: 'CALIBRATED', accentColor: '#38bdf8', metric: 'Focal Image Solver',    coverImage: '/img/19.png' },
    { id: 'magnetic-field',       classNum: 10, academicLevel: 'Class 10 Physics', name: 'Solenoid Magnetic Field & Biot-Savart',      badge: 'MAGNETISM',          description: 'Axial flux density, soft iron core amplification, and Hall-effect Gaussmeter readings.',                                                      route: '/labs/solenoid-biot-savart',  status: 'CALIBRATED', accentColor: '#a855f7', metric: 'Gaussmeter Readout',    coverImage: '/img/20.png' },
    // CLASS 11
    { id: 'projectile',    classNum: 11, academicLevel: 'Class 11 Physics', name: 'Aerodynamic Ballistics & Projectile Drag',    badge: 'KINEMATICS',          description: 'Quadratic atmospheric air drag, crosswinds, and vacuum comparison using RK4.',                                                               route: '/labs/projectile',            status: 'CALIBRATED', accentColor: '#38bdf8', metric: 'Quadratic Drag RK4',    coverImage: '/img/21.png' },
    { id: 'waves',         classNum: 11, academicLevel: 'Class 11 Physics', name: 'Wave Superposition & Resonance Bench',         badge: 'WAVE OPTICS',         description: 'Interference antinodes, standing wave harmonics, phase shifts, and wave ripple tank.',                                                         route: '/labs/waves',                 status: 'CALIBRATED', accentColor: '#10b981', metric: 'Harmonic Synthesizer',  coverImage: '/img/22.png' },
    { id: 'spring-shm',    classNum: 11, academicLevel: 'Class 11 Physics', name: 'Damped Spring-Mass SHM Oscillator',            badge: 'OSCILLATIONS',        description: "Hooke's law, RK4 damped simple harmonic motion, period T, and kinetic/potential energy curves.",                                             route: '/labs/spring-shm',            status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'SHM RK4 Solver',        coverImage: '/img/23.png' },
    { id: 'circular-motion',classNum: 11, academicLevel: 'Class 11 Physics', name: 'Centripetal Force & Circular Dynamics',       badge: 'ROTATIONAL DYNAMICS', description: 'Centripetal acceleration, tangential speed, tether tension force, and rotational RPM curves.',                                               route: '/labs/circular-motion',       status: 'CALIBRATED', accentColor: '#f59e0b', metric: 'Rotational Dynamics',   coverImage: '/img/24.png' },
    // CLASS 12
    { id: 'electrostatics', classNum: 12, academicLevel: 'Class 12 Physics', name: 'Coulomb Force & 3D Field Lines',              badge: 'ELECTROMAGNETISM',    description: 'Multipole charge interactions, volumetric electrostatic field tubes, and dielectric permittivity attenuation.',                           route: '/labs/electrostatics',        status: 'CALIBRATED', accentColor: '#8b5cf6', metric: 'Vector Field Generator', coverImage: '/img/25.png' },
    { id: 'cyclotron',      classNum: 12, academicLevel: 'Class 12 Physics', name: 'Cyclotron Particle Accelerator',              badge: 'NUCLEAR PHYSICS',     description: 'Lorentz force particle spiral acceleration, cyclotron resonance frequency, and MeV exit telemetry.',                                      route: '/labs/cyclotron',             status: 'CALIBRATED', accentColor: '#00f5d4', metric: 'Lorentz Force Engine',  coverImage: '/img/26.png' },
    { id: 'photoelectric',  classNum: 12, academicLevel: 'Class 12 Physics', name: "Einstein's Photoelectric Effect",             badge: 'QUANTUM PHYSICS',     description: 'Threshold frequency, cathode work functions, stopping potential, and photocurrent saturation.',                                           route: '/labs/photoelectric',         status: 'CALIBRATED', accentColor: '#ef4444', metric: 'Quantum Photon Solver', coverImage: '/img/27.png' },
    { id: 'metre-bridge',   classNum: 12, academicLevel: 'Class 12 Physics', name: 'Precision Wheatstone Metre Bridge',           badge: 'PRECISION INSTRUMENTS',description: 'Null-deflection galvanometer balancing, unknown resistance calculation, and resistivity determination.',                                 route: '/labs/wheatstone-resistivity',status: 'CALIBRATED', accentColor: '#f59e0b', metric: 'Null Deflection Engine', coverImage: '/img/28.png' },
  ];

  const filteredLabs =
    selectedClass === null
      ? labs
      : labs.filter((lab) => lab.classNum === selectedClass);

  return (
    <div
      className="min-h-screen pb-16"
      style={{
        background: 'var(--dp-color-ground)',
        color: 'var(--dp-color-ink)',
        fontFamily: 'var(--dp-typography-face)',
      }}
    >
      {/* ── Top Header Banner — pink clay tray ─────────────────────── */}
      <div className="px-6 pt-8 pb-4">
        <div className="max-w-7xl mx-auto">
          <div
            className="p-6 md:p-8 relative overflow-hidden"
            style={{
              borderRadius: 'var(--dp-radius-tray)',
              background: 'var(--dp-color-accent)',
              boxShadow:
                '0 12px 48px -8px rgba(56,49,57,0.18), inset 3px 3px 10px rgba(255,255,255,0.72), inset -3px -3px 10px rgba(56,49,57,0.12)',
            }}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="max-w-2xl">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 mb-3 text-xs font-semibold tracking-wider"
                  style={{
                    borderRadius: 'var(--dp-radius-control)',
                    background: 'var(--dp-color-surface)',
                    color: 'var(--dp-color-ink)',
                    boxShadow: '0 3px 10px -3px rgba(56,49,57,0.14)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>PHYSIX LAB · VIRTUAL RESEARCH BENCH</span>
                </div>
                <h1
                  className="text-3xl md:text-4xl font-black tracking-tight"
                  style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}
                >
                  Physics Beyond Boundaries
                </h1>
                <p
                  className="text-sm mt-2 leading-relaxed"
                  style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}
                >
                  Explore 28 college-calibrated 3D virtual experiments mapped directly to the Class 6–12 curriculum.
                  Every lab features SI numerical solvers (RK4, Verlet), dynamic PBR viewports, and continuous 60fps telemetry.
                </p>
              </div>

              {/* Quick metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                {[
                  { val: '28',    label: 'Total Labs',   bg: 'var(--dp-color-surface)' },
                  { val: '4/Class', label: '6–12',       bg: 'var(--dp-color-surface-support)' },
                  { val: 'RK4',   label: 'Solvers',      bg: 'var(--dp-color-surface-compare)' },
                  { val: '60fps', label: 'PBR 3D',       bg: 'var(--dp-color-surface-warm)' },
                ].map(m => (
                  <div
                    key={m.label}
                    className="p-3.5 text-center"
                    style={{
                      borderRadius: '20px',
                      background: m.bg,
                      boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.09)',
                    }}
                  >
                    <span className="text-lg font-black block" style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}>
                      {m.val}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider block mt-0.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Class filter pills */}
            <div
              className="flex flex-wrap items-center gap-2 mt-6 pt-5"
              style={{ borderTop: '1px solid rgba(56,49,57,0.12)' }}
            >
              {classesList.map((c) => (
                <button
                  key={c.label}
                  onClick={() => setSelectedClass(c.num)}
                  aria-pressed={selectedClass === c.num}
                  className="text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
                  style={{
                    padding: '0.4em 1em',
                    borderRadius: 'var(--dp-radius-control)',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'var(--dp-typography-face)',
                    background: selectedClass === c.num ? 'var(--dp-color-ink)' : 'var(--dp-color-surface)',
                    color: selectedClass === c.num ? 'var(--dp-color-surface)' : 'var(--dp-color-ink)',
                    boxShadow: selectedClass === c.num
                      ? '0 4px 12px -3px rgba(56,49,57,0.22)'
                      : '0 3px 10px -3px rgba(56,49,57,0.12), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.09)',
                    transition: 'all 180ms ease',
                  }}
                >
                  {c.label}
                </button>
              ))}
              <span
                className="ml-auto text-xs font-semibold"
                style={{ color: 'var(--dp-color-ink-secondary)' }}
              >
                {filteredLabs.length} experiment{filteredLabs.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Horizontal Scroll Carousel ─────────────────────────────────── */}
      <div className="mt-6">
        <CurvedCarousel
          items={filteredLabs}
          previewRenderer={(lab) => {
            const PreviewSVG = previewMap[lab.id] ?? PendulumPreview;
            return <PreviewSVG accent={lab.accentColor} />;
          }}
        />
      </div>

      {/* Footer */}
      <div
        className="mt-12 flex items-center justify-center gap-2.5 text-xs font-semibold pb-10"
        style={{ color: 'var(--dp-color-ink-secondary)' }}
      >
        <Atom className="w-4 h-4" style={{ color: 'var(--dp-color-surface-compare)' }} />
        <span>PHYSIX LAB · CLAY INTELLIGENCE GRID · {filteredLabs.length} EXPERIMENTS ACTIVE</span>
        <Zap className="w-4 h-4" style={{ color: 'var(--dp-color-surface-warm)' }} />
      </div>
    </div>
  );
}
