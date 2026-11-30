'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';
import { CinematicCameraRig } from './CinematicCameraRig';

export interface Solenoid3DViewportProps {
  currentI: number; // Current in Amps
  turnsN: number; // Total turns
  solenoidLengthM: number; // Length in meters (0.1 to 0.5)
  solenoidRadiusM: number; // Radius in meters
  probePositionZ: number; // Probe location (-0.25 to +0.25 m)
  corePermeabilityMuR: number; // 1.0 (Air) or ~500 (Soft iron)
  isPlaying?: boolean;
  timeScale?: number;
  cameraPreset?: 'orbit' | 'front' | 'top' | 'instrument';
}

export const Solenoid3DViewport: React.FC<Solenoid3DViewportProps> = ({
  currentI = 2.5,
  turnsN = 500,
  solenoidLengthM = 0.25,
  solenoidRadiusM = 0.03,
  probePositionZ = 0.0,
  corePermeabilityMuR = 1.0,
  isPlaying = true,
  timeScale = 1.0,
  cameraPreset = 'orbit',
}) => {
  const probeGroupRef = useRef<THREE.Group>(null);
  const fluxLinesGroupRef = useRef<THREE.Group>(null);
  const currentArrowsGroupRef = useRef<THREE.Group>(null);
  const phaseRef = useRef<number>(0);

  // Scaled 3D dimensions
  // 1 m in real life -> 8.0 units in 3D scene
  const length3D = Math.max(1.8, solenoidLengthM * 10);
  const radius3D = Math.max(0.6, solenoidRadiusM * 20);
  const probe3DZ = (probePositionZ / Math.max(0.01, solenoidLengthM)) * (length3D / 2);

  const numHelicalTurns = Math.min(28, Math.max(10, Math.round(turnsN / 25)));

  // 3D Helical Coil Curve - optimized sampling for high 60fps performance across mobile & integrated GPUs
  const coilCurve = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const steps = numHelicalTurns * 16;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const z = (frac - 0.5) * length3D;
      const angle = frac * numHelicalTurns * Math.PI * 2;
      const x = Math.cos(angle) * radius3D;
      const y = Math.sin(angle) * radius3D;
      points.push(new THREE.Vector3(x, y + 1.6, z));
    }
    return new THREE.CatmullRomCurve3(points);
  }, [numHelicalTurns, length3D, radius3D]);

  // Magnetic Field Lines Loops (Elliptical paths looping through interior & outside)
  const fieldLineLoops = useMemo(() => {
    const loops: THREE.Vector3[][] = [];
    const numLoops = 6;
    for (let i = 0; i < numLoops; i++) {
      const angle = (i / numLoops) * Math.PI * 2;
      const rOuter = radius3D * 2.2;
      const points: THREE.Vector3[] = [];
      const loopSteps = 48;
      for (let s = 0; s <= loopSteps; s++) {
        const u = (s / loopSteps) * Math.PI * 2;
        // z extends through the length of solenoid
        const z = Math.cos(u) * (length3D * 0.72);
        // radial distance expands outside, compresses inside
        const isInside = Math.abs(z) < length3D * 0.45 && Math.sin(u) > 0;
        const r = isInside ? radius3D * 0.45 : rOuter * Math.abs(Math.sin(u)) + radius3D * 0.5;
        const x = Math.cos(angle) * r;
        const y = 1.6 + Math.sin(angle) * r;
        points.push(new THREE.Vector3(x, y, z));
      }
      loops.push(points);
    }
    return loops;
  }, [length3D, radius3D]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    phaseRef.current += delta * timeScale * Math.max(0.5, currentI);

    // Dynamic axial motion or animation for the Hall sensor probe
    if (probeGroupRef.current) {
      probeGroupRef.current.position.z = THREE.MathUtils.lerp(
        probeGroupRef.current.position.z,
        probe3DZ,
        0.1
      );
    }

    if (fluxLinesGroupRef.current && currentI > 0) {
      // Gentle pulsing of field lines proportional to current
      fluxLinesGroupRef.current.rotation.z = Math.sin(phaseRef.current * 0.5) * 0.02;
    }
  });

  const isIronCore = corePermeabilityMuR > 1.5;
  const fieldIntensity = Math.min(1.0, (currentI / 5.0) * (isIronCore ? 1.0 : 0.8));

  return (
    <>
      <CinematicCameraRig
        preset={cameraPreset}
        presetPositions={{
          orbit: [4.2, 3.2, 5.2],
          front: [0, 1.8, 5.5],
          top: [0, 7.8, 0.1],
          instrument: [0, 2.0, 3.2],
        }}
        target={[0, 1.6, 0]}
      />

      <StudioLaboratoryStage />

      {/* Main Solenoid Test Rig */}
      <group position={[0, 0, 0]}>
        {/* Lab Optical/Bench Mounting Base */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[3.2, 0.12, 5.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} metalness={0.1} />
        </mesh>
        {/* Dual Polished Aluminum Guide Rails */}
        {[-0.8, 0.8].map((x, idx) => (
          <mesh key={`bench-rail-${idx}`} position={[x, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 5.0, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>
        ))}

        {/* Central Metre / Millimetre Axis Scale */}
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.3, 0.01, 4.6]} />
          <meshStandardMaterial color="#fefce8" roughness={0.7} />
        </mesh>
        {Array.from({ length: 21 }).map((_, i) => {
          const zPos = (i - 10) * 0.22;
          const isCenter = i === 10;
          return (
            <group key={`metric-tick-${i}`} position={[0, 0.155, zPos]}>
              <mesh>
                <boxGeometry args={[isCenter ? 0.24 : 0.14, 0.005, 0.008]} />
                <meshBasicMaterial color={isCenter ? '#ef4444' : '#475569'} />
              </mesh>
              {i % 5 === 0 && (
                <Text
                  position={[0.18, 0.01, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={0.065}
                  color={isCenter ? '#b91c1c' : '#334155'}
                  anchorX="left"
                  anchorY="middle"
                >
                  {`${(i - 10) * 2.5} cm`}
                </Text>
              )}
            </group>
          );
        })}

        {/* Solenoid Mounting Stanchions (Left & Right support uprights) */}
        {[-length3D / 2 - 0.15, length3D / 2 + 0.15].map((zPos, idx) => (
          <group key={`stanchion-${idx}`} position={[0, 0.8, zPos]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.35, 1.4, 0.18]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
            </mesh>
            {/* Clamping Collar ring */}
            <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[radius3D * 1.15, radius3D * 1.15, 0.14, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Cylindrical Former Tube / Core Cylinder */}
        <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius3D * 0.94, radius3D * 0.94, length3D, 32]} />
          {isIronCore ? (
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.35} />
          ) : (
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={0.88}
              transparent
              opacity={0.85}
              roughness={0.1}
              ior={1.48}
            />
          )}
        </mesh>

        {/* Realistic Wound Copper Helical Coil */}
        <mesh>
          <tubeGeometry args={[coilCurve, numHelicalTurns * 16, 0.038, 8, false]} />
          <meshStandardMaterial
            color="#d97706"
            metalness={0.88}
            roughness={0.22}
            emissive={currentI > 0 ? '#b45309' : '#000000'}
            emissiveIntensity={Math.min(0.6, currentI * 0.12)}
          />
        </mesh>

        {/* Terminal Connection Posts with Red/Black Banana Plugs */}
        <group position={[radius3D + 0.2, 1.6, -length3D / 2]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.28, 16]} />
            <meshStandardMaterial color="#dc2626" roughness={0.3} />
          </mesh>
          <Text position={[0.2, 0, 0]} fontSize={0.08} color="#dc2626" anchorX="left" anchorY="middle">
            + {currentI.toFixed(1)}A
          </Text>
        </group>
        <group position={[radius3D + 0.2, 1.6, length3D / 2]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.28, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.3} />
          </mesh>
          <Text position={[0.2, 0, 0]} fontSize={0.08} color="#334155" anchorX="left" anchorY="middle">
            GND
          </Text>
        </group>

        {/* 3D Magnetic Flux Lines Visualization (Visible when current > 0) */}
        {currentI > 0.05 && (
          <group ref={fluxLinesGroupRef}>
            {fieldLineLoops.map((points, loopIdx) => {
              const curve = new THREE.CatmullRomCurve3(points, true);
              return (
                <mesh key={`flux-loop-${loopIdx}`}>
                  <tubeGeometry args={[curve, 48, 0.012, 6, true]} />
                  <meshStandardMaterial
                    color="#06b6d4"
                    emissive="#0891b2"
                    emissiveIntensity={fieldIntensity * 0.8}
                    transparent
                    opacity={0.65 + fieldIntensity * 0.3}
                  />
                </mesh>
              );
            })}
          </group>
        )}

        {/* SLIDING AXIAL HALL-EFFECT GAUSSMETER PROBE */}
        <group ref={probeGroupRef} position={[0, 0, probe3DZ]}>
          {/* Probe Base Rider on Bench Rails */}
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[1.4, 0.12, 0.4]} />
            <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.4} />
          </mesh>

          {/* Vertical Telescopic Vernier Stalk */}
          <mesh position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 1.4, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Hall Effect Sensor Wand Head along the Solenoid Central Axis (z-axis) */}
          <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.7, 16]} />
            <meshStandardMaterial color="#0284c7" metalness={0.6} roughness={0.3} />
          </mesh>

          {/* Active Gallium Arsenide Sensor Chip at probe tip */}
          <mesh position={[0, 1.6, 0.35]}>
            <boxGeometry args={[0.07, 0.07, 0.04]} />
            <meshStandardMaterial color="#e11d48" emissive="#be123c" emissiveIntensity={0.6} />
          </mesh>

          {/* Floating Miniature Readout Callout above the probe */}
          <group position={[0, 2.15, 0]}>
            <mesh>
              <planeGeometry args={[1.1, 0.42]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
            </mesh>
            <Text position={[0, 0.08, 0.01]} fontSize={0.07} color="#0369a1" anchorX="center" anchorY="middle">
              GAUSSMETER PROBE
            </Text>
            <Text
              position={[0, -0.08, 0.01]}
              fontSize={0.09}
              color="#0f172a"
              anchorX="center"
              anchorY="middle"
            >
              {`z = ${(probePositionZ * 100).toFixed(1)} cm`}
            </Text>
          </group>
        </group>
      </group>
    </>
  );
};
