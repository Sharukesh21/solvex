'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Pendulum3DProps {
  length: number;
  mass: number;
  theta: number; // current angle in radians
  tangentialVelocity: number;
  tension: number;
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
  onAngleChange?: (newThetaRad: number) => void;
}

export function Pendulum3DViewport({
  length,
  mass,
  theta,
  tangentialVelocity,
  tension,
  showVectors,
  cameraPreset,
  onAngleChange,
}: Pendulum3DProps) {
  const armRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);

  const bobRadius = Math.max(0.14, Math.min(0.35, 0.14 + Math.cbrt(mass) * 0.08));

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#a855f7"
        secondaryColor="#38bdf8"
        stageRadius={3.6}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={15}
          maxPolarAngle={Math.PI / 2 + 0.05}
        />

        {/* ── SIMPLE PENDULUM APPARATUS ALONE (NO BACKGROUND CIRCLES/JARS) ── */}
        <group position={[0, 0, 0]}>
          {/* Base plate on clean bench */}
          <mesh position={[0, -2.4, 0]} receiveShadow>
            <boxGeometry args={[2.4, 0.16, 1.4]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.15} />
          </mesh>

          {/* Left Vertical Stand Pole */}
          <mesh position={[-1.1, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 5.2, 32]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.12} />
          </mesh>
          <mesh position={[-1.1, 2.8, 0]}>
            <sphereGeometry args={[0.13, 32, 32]} />
            <meshStandardMaterial color="#a855f7" roughness={0.3} />
          </mesh>

          {/* Right Vertical Stand Pole */}
          <mesh position={[1.1, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 5.2, 32]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.12} />
          </mesh>
          <mesh position={[1.1, 2.8, 0]}>
            <sphereGeometry args={[0.13, 32, 32]} />
            <meshStandardMaterial color="#a855f7" roughness={0.3} />
          </mesh>

          {/* Top horizontal suspension bar */}
          <mesh position={[0, 2.8, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 2.2, 32]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.12} />
          </mesh>

          {/* Center Suspension Pivot Hub */}
          <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.2, 32]} />
            <meshStandardMaterial color="#a855f7" roughness={0.25} />
          </mesh>
        </group>

        {/* SWINGING PENDULUM ARM ASSEMBLY (DYNAMICALLY DRIVEN BY LIVE THETA) */}
        <group position={[0, 2.8, 0]} rotation={[0, 0, theta]} ref={armRef}>
          {/* Suspension wire */}
          <mesh position={[0, -length / 2, 0]}>
            <cylinderGeometry args={[0.012, 0.012, length, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.1} />
          </mesh>

          {/* Spherical Pendulum Bob */}
          <group position={[0, -length, 0]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[bobRadius, 64, 64]} />
              <meshStandardMaterial
                color="#f8fafc"
                emissive="#a855f7"
                emissiveIntensity={0.2}
                metalness={0.96}
                roughness={0.08}
              />
            </mesh>
            {/* Soft Equipotential Waist Ring */}
            <mesh>
              <torusGeometry args={[bobRadius * 1.015, 0.018, 16, 64]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
