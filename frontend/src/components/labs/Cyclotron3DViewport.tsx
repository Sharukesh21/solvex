'use client';

import React, { useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Cyclotron3DViewportProps {
  magneticFieldB: number; // Tesla
  frequencyRf: number; // MHz
  deeRadiusM: number;
  rfVoltageKv: number;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Cyclotron3DViewport({
  magneticFieldB,
  frequencyRf,
  deeRadiusM,
  rfVoltageKv,
  cameraPreset,
}: Cyclotron3DViewportProps) {
  const protonRef = useRef<THREE.Group>(null);
  const protonTrailRef = useRef<THREE.Line>(null);
  const trailPointsRef = useRef<THREE.Vector3[]>([]);

  // Simulation particle state
  const simRef = useRef({
    x: 0.05,
    y: 0.0,
    vx: 0,
    vy: 1.2,
    time: 0,
    energyMev: 0.01,
  });

  const qOverM = 1.0; // normalized charge-to-mass ratio for visual scale

  useFrame((_, delta) => {
    const s = simRef.current;
    const dt = Math.min(0.04, delta);
    s.time += dt;

    // True RF Electric Field Phase across the Dee gap (x = 0):
    // E_rf(t) = E_0 * sin(2 * pi * f_rf * t)
    const rfOmega = 2 * Math.PI * frequencyRf;
    const rfPhase = Math.sin(rfOmega * s.time);

    // 1. Magnetic Lorentz Force in the Dees (acting perpendicular to velocity):
    // B is directed along +Z: a_x = (q/m) * vy * B, a_y = -(q/m) * vx * B
    const ax = qOverM * s.vy * magneticFieldB * 2.0;
    const ay = -qOverM * s.vx * magneticFieldB * 2.0;

    s.vx += ax * dt;
    s.vy += ay * dt;

    // 2. Physical Dee Gap Acceleration (Crossing x = 0):
    // If the particle crosses the gap when the RF electric field is aligned with its motion, it accelerates!
    // If the RF field opposes its motion (out of resonance), it decelerates!
    if (Math.abs(s.x) < 0.08) {
      // Direction of motion across gap
      const dirX = s.vx > 0 ? 1 : -1;
      const effectiveKick = (rfVoltageKv / 100) * 0.15 * rfPhase * dirX;

      if (s.vx > 0) {
        s.vx = Math.max(0.1, s.vx + effectiveKick);
      } else {
        s.vx = Math.min(-0.1, s.vx - effectiveKick);
      }
      s.energyMev = Math.max(0.001, s.energyMev + effectiveKick * 0.5);
    }

    s.x += s.vx * dt;
    s.y += s.vy * dt;

    const currentR = Math.sqrt(s.x * s.x + s.y * s.y);

    // Reset loop if particle exceeds Dee outer radius
    if (currentR > deeRadiusM * 4.2 || s.energyMev < 0.005) {
      s.x = 0.05;
      s.y = 0.0;
      s.vx = 0;
      s.vy = 1.2;
      s.energyMev = 0.01;
      s.time = 0;
      trailPointsRef.current = [];
    }

    if (protonRef.current) {
      protonRef.current.position.set(s.x, 0.1, s.y);
    }

    // Trajectory buffer
    if (trailPointsRef.current.length < 240) {
      trailPointsRef.current.push(new THREE.Vector3(s.x, 0.1, s.y));
      if (protonTrailRef.current && trailPointsRef.current.length > 1) {
        protonTrailRef.current.geometry.setFromPoints(trailPointsRef.current);
      }
    } else {
      trailPointsRef.current.shift();
      trailPointsRef.current.push(new THREE.Vector3(s.x, 0.1, s.y));
      if (protonTrailRef.current) {
        protonTrailRef.current.geometry.setFromPoints(trailPointsRef.current);
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#030712', 12, 35]} />

      <ambientLight intensity={1.3} />
      <directionalLight position={[6, 12, 8]} intensity={1.4} castShadow />
      <pointLight position={[0, 2, 0]} intensity={2.0} color="#c8d8ff" distance={8} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping
        dampingFactor={0.05}
        minDistance={3}
        maxDistance={25}
      />

      <gridHelper args={[20, 20, '#c0c5d8', '#d0d4e8']} position={[0, -2, 0]} />

      {/* D-SHAPED ELECTRODE CAVITY ASSEMBLY (DEES) */}
      <group position={[0, 0, 0]}>
        {/* Left Semi-Circular Dee D1 */}
        <mesh position={[-0.1, 0, 0]}>
          <cylinderGeometry args={[4.5, 4.5, 0.4, 32, 1, false, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial
            color="#0284c7"
            metalness={0.9}
            roughness={0.15}
            transparent
            opacity={0.7}
          />
        </mesh>

        {/* Right Semi-Circular Dee D2 */}
        <mesh position={[0.1, 0, 0]}>
          <cylinderGeometry args={[4.5, 4.5, 0.4, 32, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial
            color="#0284c7"
            metalness={0.9}
            roughness={0.15}
            transparent
            opacity={0.7}
          />
        </mesh>

        {/* TOP ELECTROMAGNET POLE PIECE (NORTH) */}
        <mesh position={[0, 2.2, 0]}>
          <cylinderGeometry args={[4.8, 4.8, 1.2, 32]} />
          <meshStandardMaterial color="#c8d4e4" metalness={0.4} roughness={0.3} />
        </mesh>

        {/* BOTTOM ELECTROMAGNET POLE PIECE (SOUTH) */}
        <mesh position={[0, -2.2, 0]}>
          <cylinderGeometry args={[4.8, 4.8, 1.2, 32]} />
          <meshStandardMaterial color="#c8d4e4" metalness={0.4} roughness={0.3} />
        </mesh>

        {/* REAL-TIME PROTON TRAJECTORY TRAIL */}
        <primitive
          object={
            new THREE.Line(
              new THREE.BufferGeometry(),
              new THREE.LineBasicMaterial({ color: 0x5b8dee, linewidth: 2 })
            )
          }
          ref={protonTrailRef}
        />

        {/* LIVE ACCELERATING PROTON PARTICLE */}
        <group ref={protonRef} position={[0, 0.1, 0]}>
          <mesh>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh>
            <ringGeometry args={[0.18, 0.22, 16]} />
            <meshBasicMaterial color="#00f5d4" />
          </mesh>
        </group>
      </group>
    </>
  );
}
