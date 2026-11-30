'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';
import { CinematicCameraRig } from './CinematicCameraRig';

export interface Hydrometer3DViewportProps {
  fluidDensityKgM3: number; // e.g. 700 to 1300 kg/m3
  referenceDensityKgM3?: number; // default 1000 kg/m3 (water)
  hydrometerMassGrams?: number; // total mass of hydrometer float ~ 45g
  isPlaying?: boolean;
  timeScale?: number;
  cameraPreset?: 'orbit' | 'front' | 'top' | 'instrument';
}

export const Hydrometer3DViewport: React.FC<Hydrometer3DViewportProps> = ({
  fluidDensityKgM3 = 1000,
  referenceDensityKgM3 = 1000,
  hydrometerMassGrams = 45,
  isPlaying = true,
  timeScale = 1.0,
  cameraPreset = 'orbit',
}) => {
  const hydrometerGroupRef = useRef<THREE.Group>(null);
  const fluidSurfaceMeshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef<number>(0);

  // Specific gravity
  const specificGravity = Math.max(0.5, Math.min(2.0, fluidDensityKgM3 / referenceDensityKgM3));

  // Physics calculation for hydrometer immersion depth:
  // Hydrometer mass M is balanced by displaced fluid volume: M = rho_fluid * V_submerged
  // In heavier liquids (higher SG), it floats higher (sinks less).
  // In lighter liquids (lower SG), it floats lower (sinks deeper).
  // Reference equilibrium: at SG = 1.0, baseline offset is y = 0.
  // When SG decreases, immersion increases -> hydrometer moves down (negative y).
  // When SG increases, immersion decreases -> hydrometer rises up (positive y).
  const equilibriumY = (specificGravity - 1.0) * 1.6;

  // Fluid color based on density/type
  const getFluidColor = (rho: number) => {
    if (rho <= 800) return '#ffd166'; // Kerosene/petrol warm amber
    if (rho <= 900) return '#e0f2fe'; // Alcohol/oil clear light blue
    if (rho <= 1050) return '#38bdf8'; // Water cyan
    if (rho <= 1180) return '#0284c7'; // Saline / brine deep cyan
    return '#818cf8'; // Glycerin / heavy liquid lavender blue
  };

  // Transient 2nd-Order Archimedean Buoyancy Dynamics:
  // m * y'' + c * y' + (rho * g * A) * (y - y_eq) = 0
  const currentY = useRef<number>(0);
  const velocityY = useRef<number>(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(0.05, delta * timeScale);
    timeRef.current += dt * 3.0;

    // Archimedean restoring force & viscous drag in fluid
    const omegaN = 6.2;
    const zeta = 0.28;
    const displacement = currentY.current - equilibriumY;
    const accel = -2 * zeta * omegaN * velocityY.current - Math.pow(omegaN, 2) * displacement;

    velocityY.current += accel * dt;
    currentY.current += velocityY.current * dt;

    if (hydrometerGroupRef.current) {
      // Gentle surface wave micro-bobbing + step transient
      const microBob = Math.sin(timeRef.current * 1.5) * 0.018;
      hydrometerGroupRef.current.position.y = currentY.current + microBob;

      // Hydrodynamic self-centering rocking
      hydrometerGroupRef.current.rotation.z = Math.sin(timeRef.current * 0.8) * 0.015 * Math.exp(-0.02 * (timeRef.current % 12));
      hydrometerGroupRef.current.rotation.x = Math.cos(timeRef.current * 0.6) * 0.009 * Math.exp(-0.02 * (timeRef.current % 12));
    }
  });

  const fluidColor = getFluidColor(fluidDensityKgM3);

  return (
    <>
      <CinematicCameraRig
        preset={cameraPreset}
        presetPositions={{
          orbit: [0, 2.2, 5.8],
          front: [0, 1.8, 5.2],
          top: [0, 7.5, 0.1],
          instrument: [0, 2.0, 3.2],
        }}
        target={[0, 1.2, 0]}
      />

      <StudioLaboratoryStage />

      {/* Main Hydrometer Test Assembly */}
      <group position={[0, 0, 0]}>
        {/* Heavy Lab Base Stand / Mat */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[1.5, 1.6, 0.08, 48]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[1.35, 1.35, 0.01, 48]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>

        {/* Graduated Glass Cylinder / Hydrometer Jar */}
        {/* Jar Base */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.85, 0.9, 0.06, 36]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Outer Borosilicate Glass Jar Body */}
        <mesh position={[0, 2.0, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 3.7, 40, 1, true]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transmission={0.92}
            opacity={1}
            transparent
            roughness={0.06}
            ior={1.52}
            thickness={0.08}
            depthWrite={false}
          />
        </mesh>

        {/* Glass Bottom Seal */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.04, 36]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.1} />
        </mesh>

        {/* Glass Top Rim Pour Spout */}
        <mesh position={[0, 3.86, 0]}>
          <torusGeometry args={[0.62, 0.025, 16, 40]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.1} />
        </mesh>

        {/* Column Volume Graduations (Tick rings along the jar) */}
        {Array.from({ length: 15 }).map((_, i) => {
          const yPos = 0.5 + i * 0.22;
          const isMajor = i % 5 === 0;
          return (
            <group key={`jar-tick-${i}`} position={[0, yPos, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.622, isMajor ? 0.007 : 0.0035, 8, 36]} />
                <meshBasicMaterial color={isMajor ? '#475569' : '#94a3b8'} />
              </mesh>
              {isMajor && (
                <Text
                  position={[0.72, 0, 0]}
                  rotation={[0, -Math.PI / 4, 0]}
                  fontSize={0.08}
                  color="#475569"
                  anchorX="left"
                  anchorY="middle"
                >
                  {`${(i + 1) * 20} ml`}
                </Text>
              )}
            </group>
          );
        })}

        {/* Liquid Column Inside Jar */}
        <mesh position={[0, 1.75, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 3.2, 36]} />
          <meshPhysicalMaterial
            color={fluidColor}
            transmission={0.75}
            transparent
            opacity={0.85}
            roughness={0.12}
            ior={1.33}
          />
        </mesh>

        {/* Top Liquid Meniscus / Surface */}
        <mesh ref={fluidSurfaceMeshRef} position={[0, 3.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.598, 36]} />
          <meshStandardMaterial color={fluidColor} roughness={0.1} metalness={0.1} transparent opacity={0.88} />
        </mesh>

        {/* FLOATING GLASS HYDROMETER APPARATUS */}
        <group ref={hydrometerGroupRef} position={[0, equilibriumY, 0]}>
          {/* Hydrometer Weighted Ballast Bulb (Bottom Spherical Reservoir) */}
          <mesh position={[0, 1.15, 0]}>
            <sphereGeometry args={[0.32, 32, 32]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              transmission={0.85}
              roughness={0.1}
              transparent
              opacity={0.92}
              ior={1.5}
            />
          </mesh>

          {/* Lead Shot Pellets Ballast inside the bottom bulb */}
          <group position={[0, 1.05, 0]}>
            {/* Dark Metallic Ballast Core */}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.22, 20, 20]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.4} />
            </mesh>
            {/* Tiny Pellet details */}
            {[-0.1, 0, 0.1].map((x, xi) =>
              [-0.1, 0, 0.1].map((z, zi) => (
                <mesh key={`shot-${xi}-${zi}`} position={[x * 0.8, 0.08, z * 0.8]}>
                  <sphereGeometry args={[0.045, 10, 10]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
                </mesh>
              ))
            )}
            {/* Wax/Resin ballast seal cap */}
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 0.03, 16]} />
              <meshStandardMaterial color="#b45309" roughness={0.7} />
            </mesh>
          </group>

          {/* Hydrometer Middle Air Expansion Bulb (Bouyancy Float Chamber) */}
          <mesh position={[0, 1.85, 0]}>
            <cylinderGeometry args={[0.26, 0.3, 1.0, 32]} />
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={0.92}
              roughness={0.06}
              transparent
              opacity={0.95}
              ior={1.5}
            />
          </mesh>

          {/* Neck transition */}
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.1, 0.26, 0.16, 24]} />
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={0.92}
              roughness={0.06}
              transparent
              opacity={0.95}
              ior={1.5}
            />
          </mesh>

          {/* Hydrometer Upper Calibrated Stem */}
          <mesh position={[0, 3.4, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 1.9, 24]} />
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={0.9}
              roughness={0.08}
              transparent
              opacity={0.95}
              ior={1.5}
            />
          </mesh>

          {/* Rounded Sealed Top Cap */}
          <mesh position={[0, 4.36, 0]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.2} />
          </mesh>

          {/* Calibrated Paper Scale Strip Inside Stem */}
          <mesh position={[0, 3.4, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 1.7, 16]} />
            <meshStandardMaterial color="#fefce8" roughness={0.8} />
          </mesh>

          {/* Precision Graduated Specific Gravity Scale Markings (0.700 to 1.300) */}
          {[
            { sg: 0.7, y: 4.15, label: '0.700' },
            { sg: 0.8, y: 3.9, label: '0.800' },
            { sg: 0.9, y: 3.65, label: '0.900' },
            { sg: 1.0, y: 3.4, label: '1.000 (H₂O)' },
            { sg: 1.1, y: 3.15, label: '1.100' },
            { sg: 1.2, y: 2.9, label: '1.200' },
            { sg: 1.3, y: 2.65, label: '1.300' },
          ].map((item, idx) => (
            <group key={`sg-mark-${idx}`} position={[0, item.y, 0]}>
              {/* Ring tick mark */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.07, 0.004, 8, 20]} />
                <meshBasicMaterial color={item.sg === 1.0 ? '#ef4444' : '#1e293b'} />
              </mesh>
              {/* Text label */}
              <Text
                position={[0.11, 0, 0]}
                fontSize={0.065}
                color={item.sg === 1.0 ? '#b91c1c' : '#334155'}
                anchorX="left"
                anchorY="middle"
              >
                {item.label}
              </Text>
            </group>
          ))}

          {/* Live Specific Gravity Indicator Callout Pin */}
          <group position={[-0.2, 3.4, 0]}>
            <mesh rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.04, 0.12, 12]} />
              <meshStandardMaterial color="#0284c7" emissive="#0284c7" emissiveIntensity={0.3} />
            </mesh>
            <Text
              position={[-0.14, 0, 0]}
              fontSize={0.09}
              color="#0284c7"
              anchorX="right"
              anchorY="middle"
            >
              {`SG: ${specificGravity.toFixed(3)}`}
            </Text>
          </group>
        </group>
      </group>
    </>
  );
};
