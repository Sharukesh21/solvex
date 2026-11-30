'use client';

import { useState } from 'react';

interface PhysicsDiagramProps {
  type: 'free-body' | 'momentum-collision' | 'optics-reflection' | 'kinematics-graph';
}

export function PhysicsDiagramRenderer({ type }: PhysicsDiagramProps) {
  const [angle, setAngle] = useState(30);

  if (type === 'free-body') {
    return (
      <div className="my-3 p-4 rounded-xl border border-[rgba(56,49,57,0.12)] bg-white/80 shadow-xs max-w-md">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--dp-color-ink)] mb-2">
          <span>📐 Free Body Diagram (FBD): Inclined Plane</span>
          <span className="text-[11px] font-mono text-emerald-600">θ = {angle}°</span>
        </div>

        <svg viewBox="0 0 300 180" className="w-full h-auto max-h-48 border border-gray-100 rounded-lg bg-slate-50">
          {/* Ground */}
          <line x1="30" y1="150" x2="270" y2="150" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 2" />
          
          {/* Incline */}
          <polygon points="40,150 250,150 250,60" fill="rgba(203, 213, 225, 0.4)" stroke="#475569" strokeWidth="2" />
          
          {/* Block on incline */}
          <g transform="translate(145, 105) rotate(-23)">
            <rect x="-20" y="-15" width="40" height="30" fill="#3b82f6" rx="3" opacity="0.85" />
            <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">m</text>
            
            {/* Normal Force N */}
            <line x1="0" y1="-15" x2="0" y2="-55" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow)" />
            <text x="6" y="-45" fill="#10b981" fontSize="11" fontWeight="bold">N</text>
            
            {/* Friction Force f */}
            <line x1="20" y1="0" x2="55" y2="0" stroke="#f59e0b" strokeWidth="2" />
            <text x="45" y="-5" fill="#f59e0b" fontSize="10" fontWeight="bold">f_k</text>
          </g>

          {/* Gravity W = mg */}
          <line x1="145" y1="105" x2="145" y2="165" stroke="#ef4444" strokeWidth="2.5" />
          <polygon points="145,170 141,162 149,162" fill="#ef4444" />
          <text x="152" y="160" fill="#ef4444" fontSize="11" fontWeight="bold">mg</text>

          {/* Incline angle indicator */}
          <path d="M 65 150 A 25 25 0 0 0 62 140" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <text x="70" y="145" fill="#64748b" fontSize="10">θ</text>
        </svg>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--dp-color-ink-secondary)]">
          <span>Component Breakdown:</span>
          <span className="font-mono text-emerald-700">N = mg cos θ · F_net = mg sin θ - f</span>
        </div>
      </div>
    );
  }

  if (type === 'momentum-collision') {
    return (
      <div className="my-3 p-4 rounded-xl border border-[rgba(56,49,57,0.12)] bg-white/80 shadow-xs max-w-md">
        <div className="text-xs font-bold text-[var(--dp-color-ink)] mb-2">
          ⚡ 1D Momentum Collision Vectors: $p = mv$
        </div>
        <svg viewBox="0 0 320 120" className="w-full h-auto max-h-36 border border-gray-100 rounded-lg bg-slate-50">
          {/* Track */}
          <line x1="20" y1="90" x2="300" y2="90" stroke="#cbd5e1" strokeWidth="3" />

          {/* Ball 1 */}
          <circle cx="70" cy="70" r="20" fill="#3b82f6" />
          <text x="70" y="74" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">m₁</text>
          {/* Velocity arrow 1 */}
          <line x1="95" y1="70" x2="140" y2="70" stroke="#3b82f6" strokeWidth="2.5" />
          <polygon points="145,70 138,66 138,74" fill="#3b82f6" />
          <text x="110" y="62" fill="#3b82f6" fontSize="10" fontWeight="bold">v₁ = +5 m/s</text>

          {/* Ball 2 */}
          <circle cx="240" cy="65" r="25" fill="#f43f5e" />
          <text x="240" y="70" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">m₂</text>
          {/* Velocity arrow 2 */}
          <line x1="210" y1="65" x2="175" y2="65" stroke="#f43f5e" strokeWidth="2.5" />
          <polygon points="170,65 177,61 177,69" fill="#f43f5e" />
          <text x="180" y="55" fill="#f43f5e" fontSize="10" fontWeight="bold">v₂ = -2 m/s</text>
        </svg>
        <div className="mt-2 text-[11px] text-gray-600 font-mono text-center">
          Total Initial Momentum: $p_i = m_1 v_1 + m_2 v_2$
        </div>
      </div>
    );
  }

  return null;
}
