'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface MagneticField3DViewportProps {
  current?: number; // Amperes
  currentAmps?: number;
  solenoidTurns?: number;
  coreRelativeMu?: number;
  wireRadius?: number;
  showFluxLines?: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function MagneticField3DViewport({
  current: directCurrent,
  currentAmps,
  solenoidTurns = 500,
  coreRelativeMu = 1.0,
  wireRadius = 0.08,
  showFluxLines = true,
  cameraPreset,
}: MagneticField3DViewportProps) {
  const current = currentAmps !== undefined ? currentAmps : (directCurrent !== undefined ? directCurrent : 2.0);
  // Deflection angle from Biot-Savart & Tangent Galvanometer law
  // tan(theta) = B_wire / B_earth
  const earthField = 35.0; // microTesla
  const wireField = Math.abs(current) * 12.0; // proportional field at compass needle
  const needleAngleRad = Math.atan(wireField / earthField) * (current >= 0 ? 1 : -1);

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#eab308"
        secondaryColor="#38bdf8"
        stageRadius={3.8}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={15}
        />

        {/* ── OERSTED'S MAGNETIC EFFECT & COMPASS EXPERIMENT ALONE ── */}
        <group position={[0, -0.4, 0]}>
          {/* Wooden / Clay Non-Magnetic Base Stand */}
          <mesh position={[0, -0.15, 0]} receiveShadow>
            <cylinderGeometry args={[2.8, 3.0, 0.2, 64]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.15} />
          </mesh>

          {/* Heavy Copper Conductor Wire carrying current along X-axis */}
          <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 6.0, 32]} />
            <meshStandardMaterial
              color="#f59e0b"
              metalness={0.92}
              roughness={0.15}
            />
          </mesh>

          {/* Wire Support Pillars (Non-magnetic Brass/Clay) */}
          {[-2.5, 2.5].map((x, i) => (
            <mesh key={i} position={[x, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.1, 1.4, 16]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.3} />
            </mesh>
          ))}

          {/* MAGNETIC COMPASS WITH DEFLECTING NEEDLE (PLACED DIRECTLY BENEATH WIRE) */}
          <group position={[0, 0.1, 0]}>
            {/* Compass Case Base */}
            <mesh position={[0, 0, 0]} castShadow>
              <cylinderGeometry args={[0.9, 0.95, 0.2, 48]} />
              <meshStandardMaterial color="#3b2d54" metalness={0.6} roughness={0.2} />
            </mesh>
            {/* Compass Dial Face with Cardinal Markings */}
            <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.85, 48]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            {/* Pivot Pin */}
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.2, 16]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} />
            </mesh>

            {/* DYNAMIC MAGNETIC NEEDLE (ROTATES IN DIRECT RESPONSE TO WIRE CURRENT) */}
            <group position={[0, 0.25, 0]} rotation={[0, -needleAngleRad, 0]}>
              {/* North Pointer (Red) */}
              <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.08, 0.7, 16]} />
                <meshStandardMaterial color="#ef4444" roughness={0.2} />
              </mesh>
              {/* South Pointer (Blue) */}
              <mesh position={[0, 0, -0.35]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.08, 0.7, 16]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.2} />
              </mesh>
              {/* Pivot center brass jewel */}
              <mesh>
                <sphereGeometry args={[0.09, 16, 16]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.9} />
              </mesh>
            </group>
          </group>

          {/* CONCENTRIC CIRCULAR BIOT-SAVART MAGNETIC FIELD FLUX RINGS */}
          {showFluxLines && Math.abs(current) > 0.1 && (
            <group position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
              {[0.6, 1.1, 1.7].map((radius, i) => (
                <mesh key={i}>
                  <torusGeometry args={[radius, 0.018, 16, 64]} />
                  <meshBasicMaterial
                    color="#00f5d4"
                    transparent
                    opacity={Math.min(0.85, Math.abs(current) * 0.25)}
                  />
                </mesh>
              ))}
            </group>
          )}
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
