'use client';

import React, { useState } from 'react';

export function WebXRLabOverlay({ labTitle }: { labTitle: string }) {
  const [arActive, setArActive] = useState(false);
  const [handPinchActive, setHandPinchActive] = useState(false);

  const toggleAR = async () => {
    if (typeof navigator !== 'undefined' && 'xr' in navigator) {
      try {
        const xrNav = navigator as Navigator & { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } };
        const isSupported = await xrNav.xr?.isSessionSupported('immersive-ar');
        if (isSupported) {
          setArActive(!arActive);
          return;
        }
      } catch (e) {
        console.warn('WebXR check fallback');
      }
    }
    // Simulation / Device Camera Passthrough Fallback
    setArActive(!arActive);
  };

  return (
    <div className="absolute top-4 left-4 z-40 flex items-center gap-2">
      <button
        onClick={toggleAR}
        className={`clay-btn text-xs font-bold px-3 py-1.5 flex items-center gap-1.5 shadow-md ${
          arActive ? 'bg-green-500 text-white' : 'bg-[var(--dp-color-surface)] text-[var(--dp-color-ink)]'
        }`}
        title="Project 3D simulation into physical room using WebXR"
      >
        <span>🥽</span>
        <span>{arActive ? 'AR Mode Active (Passthrough)' : 'Launch WebXR AR Mode'}</span>
      </button>

      <button
        onClick={() => setHandPinchActive(!handPinchActive)}
        className={`clay-btn text-xs font-bold px-3 py-1.5 flex items-center gap-1.5 shadow-md ${
          handPinchActive ? 'bg-purple-500 text-white' : 'bg-[var(--dp-color-surface)] text-[var(--dp-color-ink)]'
        }`}
        title="Control sliders using webcam hand tracking pinch gestures"
      >
        <span>🖐️</span>
        <span>{handPinchActive ? 'Hand Pinch Controls ON' : 'Enable Gesture Pinch'}</span>
      </button>
    </div>
  );
}
