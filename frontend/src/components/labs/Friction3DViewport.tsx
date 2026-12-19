'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Friction3DViewportProps {
  inclineAngleDeg: number;
  blockMass: number;
  muStatic: number;
  muKinetic: number;
  appliedForce: number;
  isSliding: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Friction3DViewport({
  inclineAngleDeg,
  blockMass,
  muStatic,
  muKinetic,
  appliedForce,
  isSliding,
  cameraPreset,
}: Friction3DViewportProps) {
  const rad = (inclineAngleDeg * Math.PI) / 180;
  const rampLength = 7.5;

  const blockMeshGroupRef = useRef<THREE.Group>(null);
  // Active block position along ramp (0 to rampLength)
  const blockPosRef = useRef<number>(rampLength * 0.7);
  const blockVelRef = useRef<number>(0);

  useFrame((_, delta) => {
    const dt = Math.min(0.04, delta);

    if (isSliding) {
      // Net downhill acceleration: a = g * (sin(theta) - mu_k * cos(theta)) + F_applied / m
      const a = 9.81 * (Math.sin(rad) - muKinetic * Math.cos(rad)) + appliedForce / Math.max(0.1, blockMass);
      blockVelRef.current += a * dt;
      blockPosRef.current -= blockVelRef.current * dt;

      // Reset when reaching bottom of incline plane
      if (blockPosRef.current < 0.8) {
        blockPosRef.current = rampLength * 0.85;
        blockVelRef.current = 0;
      }
    } else {
      blockVelRef.current = 0;
      // Gently return to starting test position
      blockPosRef.current = THREE.MathUtils.lerp(blockPosRef.current, rampLength * 0.65, 0.1);
    }

    if (blockMeshGroupRef.current) {
      blockMeshGroupRef.current.position.x = blockPosRef.current;
    }
  });

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#f59e0b"
        secondaryColor="#38bdf8"
        stageRadius={4.6}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={18}
        />

        {/* ── INCLINED PLANE FRICTION APPARATUS ALONE (NO EXTRA PROPS/JARS) ── */}
        <group position={[-rampLength / 2 + 0.5, -1.0, 0]}>
          {/* Base Hinge Mount on clean floor */}
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.2, 0.25, 0.4, 24]} />
            <meshStandardMaterial color="#a855f7" roughness={0.3} />
          </mesh>

          {/* INCLINED PLANE RAMP (ROTATES WITH USER INCLINE ANGLE SLIDER) */}
          <group rotation={[0, 0, rad]}>
            {/* Main Precision Wooden / Clay Ramp Plane */}
            <mesh position={[rampLength / 2, -0.1, 0]} receiveShadow>
              <boxGeometry args={[rampLength, 0.22, 1.8]} />
              <meshStandardMaterial
                color="#fffdf7"
                roughness={0.4}
                metalness={0.1}
              />
            </mesh>

            {/* Precision Calibrated Friction Track Strip */}
            <mesh position={[rampLength / 2, 0.015, 0]}>
              <boxGeometry args={[rampLength * 0.98, 0.02, 1.5]} />
              <meshStandardMaterial color="#334155" roughness={0.7} />
            </mesh>

            {/* DYNAMIC FRICTION BLOCK (ACTIVELY SLIDES ACCORDING TO FRICTION LAW) */}
            <group ref={blockMeshGroupRef} position={[rampLength * 0.7, 0.35, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.95, 0.55, 0.95]} />
                <meshStandardMaterial
                  color={isSliding ? '#f59e0b' : '#38bdf8'}
                  emissive={isSliding ? '#d97706' : '#0284c7'}
                  emissiveIntensity={isSliding ? 0.35 : 0.15}
                  metalness={0.2}
                  roughness={0.3}
                />
              </mesh>
              {/* Force vector indicator arrows */}
              <group position={[0, 0.4, 0]}>
                <mesh position={[-0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[0.08, 0.25, 16]} />
                  <meshBasicMaterial color={isSliding ? '#ef4444' : '#10b981'} />
                </mesh>
              </group>
            </group>

            {/* Pulley at Top of Ramp */}
            <group position={[rampLength, 0.15, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.22, 0.22, 0.1, 32]} />
                <meshStandardMaterial color="#c084fc" metalness={0.6} />
              </mesh>
            </group>
          </group>

          {/* Vertical Protractor Quadrant Arc measuring angle */}
          <mesh position={[0, 0, -1.0]}>
            <ringGeometry args={[1.6, 1.8, 32, 1, 0, Math.PI / 3]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.6} />
          </mesh>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
