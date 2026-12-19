'use client';

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Buoyancy3DViewportProps {
  fluidDensity: number; // kg/m^3
  objectDensity: number; // kg/m^3
  objectVolume: number; // m^3
  submergedFraction: number; // 0 to 1
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Buoyancy3DViewport({
  fluidDensity,
  objectDensity,
  objectVolume,
  submergedFraction,
  cameraPreset,
}: Buoyancy3DViewportProps) {
  const blockRef = useRef<THREE.Group>(null);
  const beakerRadius = 1.6;
  const beakerHeight = 3.6;

  // Real-world water surface is at y = 0.5
  // When submergedFraction = 0 (completely above water): bottom touches surface -> y = 0.5 + 0.6 = 1.1
  // When submergedFraction = 0.5 (half submerged): center is at surface -> y = 0.5
  // When submergedFraction = 1.0 (sunk): sits on bottom of beaker -> y = -1.1
  const targetY = objectDensity >= fluidDensity
    ? -1.1 // Sunk to beaker bottom
    : 1.1 - submergedFraction * 1.2; // Floating at physical equilibrium depth

  // Dynamic spring simulation for responsive user slider adjustment
  const currentYRef = useRef<number>(targetY);
  const velYRef = useRef<number>(0);
  const prevTargetRef = useRef<number>(targetY);

  useEffect(() => {
    if (Math.abs(prevTargetRef.current - targetY) > 0.02) {
      // User altered a density slider! Add a natural fluid splash impulse
      velYRef.current += (targetY - currentYRef.current) * 3.5;
      prevTargetRef.current = targetY;
    }
  }, [targetY]);

  useFrame((state, delta) => {
    const dt = Math.min(0.04, delta);
    const wave = Math.sin(state.clock.elapsedTime * 2.5) * (objectDensity >= fluidDensity ? 0.005 : 0.035);

    // Spring physics towards target depth
    const displacement = currentYRef.current - (targetY + wave);
    const springForce = -24.0 * displacement - 3.8 * velYRef.current;
    velYRef.current += springForce * dt;
    currentYRef.current += velYRef.current * dt;

    if (blockRef.current) {
      blockRef.current.position.y = currentYRef.current;
      blockRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.8) * 0.02;
    }
  });

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#00f5d4"
        secondaryColor="#38bdf8"
        stageRadius={3.6}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={15}
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        />

        {/* ── ARCHIMEDES BUOYANCY EXPERIMENT ALONE (NO EXTRA BACKGROUND JARS) ── */}
        <group position={[0, -0.2, 0]}>
          {/* Main Borosilicate Graduated Glass Beaker */}
          <group position={[0, 0, 0]}>
            {/* Outer Glass Cylinder Wall */}
            <mesh>
              <cylinderGeometry args={[beakerRadius, beakerRadius, beakerHeight, 48, 1, true]} />
              <meshPhysicalMaterial
                color="#ffffff"
                transmission={0.96}
                opacity={1}
                transparent
                roughness={0.05}
                ior={1.5}
                thickness={0.2}
              />
            </mesh>
            {/* Beaker Glass Bottom Base */}
            <mesh position={[0, -beakerHeight / 2, 0]}>
              <cylinderGeometry args={[beakerRadius, beakerRadius, 0.12, 48]} />
              <meshPhysicalMaterial
                color="#cbd5e1"
                roughness={0.1}
                transparent
                opacity={0.85}
              />
            </mesh>

            {/* Graduated metric volume scale markings */}
            {Array.from({ length: 9 }).map((_, i) => (
              <mesh key={i} position={[0, -1.2 + i * 0.35, beakerRadius - 0.02]}>
                <boxGeometry args={[i % 2 === 0 ? 0.3 : 0.15, 0.02, 0.01]} />
                <meshBasicMaterial color="#334155" />
              </mesh>
            ))}

            {/* DYNAMIC WATER COLUMN WITH REALISTIC FLUID GLOW */}
            <mesh position={[0, -0.3 + (submergedFraction * 0.15), 0]}>
              <cylinderGeometry
                args={[beakerRadius * 0.96, beakerRadius * 0.96, 2.8 + (submergedFraction * 0.3), 48]}
              />
              <meshStandardMaterial
                color={fluidDensity > 1100 ? '#0284c7' : fluidDensity < 900 ? '#f59e0b' : '#38bdf8'}
                emissive={fluidDensity > 1100 ? '#0369a1' : '#0284c7'}
                emissiveIntensity={0.2}
                transparent
                opacity={0.65}
                roughness={0.12}
              />
            </mesh>

            {/* Meniscus Line */}
            <mesh position={[0, 1.1 + (submergedFraction * 0.3), 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[beakerRadius * 0.92, beakerRadius * 0.96, 48]} />
              <meshBasicMaterial color="#00f5d4" transparent opacity={0.7} />
            </mesh>

            {/* DYNAMICALLY BOBBING SPECIMEN BLOCK WITH LIVE ARROW VECTORS */}
            <group ref={blockRef} position={[0, targetY, 0]}>
              {/* Rounded Cube Specimen Block */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.1, 1.2, 1.1]} />
                <meshStandardMaterial
                  color={objectDensity > fluidDensity ? '#64748b' : '#f9a8d4'}
                  emissive={objectDensity > fluidDensity ? '#334155' : '#ec4899'}
                  emissiveIntensity={0.2}
                  metalness={objectDensity > fluidDensity ? 0.92 : 0.15}
                  roughness={0.25}
                />
              </mesh>

              {/* Upward Buoyancy Vector Indicator (Cyan Arrow) */}
              <group position={[0, 0.9, 0]}>
                <mesh>
                  <coneGeometry args={[0.18, 0.4, 16]} />
                  <meshBasicMaterial color="#00f5d4" />
                </mesh>
                <mesh position={[0, -0.3, 0]}>
                  <cylinderGeometry args={[0.045, 0.045, 0.45, 16]} />
                  <meshBasicMaterial color="#00f5d4" />
                </mesh>
              </group>

              {/* Downward Gravity Vector Indicator (Red/Pink Arrow) */}
              <group position={[0, -0.9, 0]} rotation={[Math.PI, 0, 0]}>
                <mesh>
                  <coneGeometry args={[0.18, 0.4, 16]} />
                  <meshBasicMaterial color="#ef4444" />
                </mesh>
                <mesh position={[0, -0.3, 0]}>
                  <cylinderGeometry args={[0.045, 0.045, 0.45, 16]} />
                  <meshBasicMaterial color="#ef4444" />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
