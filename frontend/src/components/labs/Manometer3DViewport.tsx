'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Manometer3DViewportProps {
  fluidDensity: number; // kg/m^3 (water = 1000, oil = 850, brine = 1150)
  probeDepthCm: number; // 0 to 30 cm
  gaugeKPa: number;
  manometerDeltaHCm: number; // height diff in mercury U-tube
  isPlaying?: boolean;
  timeScale?: number;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Manometer3DViewport({
  fluidDensity,
  probeDepthCm,
  gaugeKPa,
  manometerDeltaHCm,
  isPlaying = true,
  timeScale = 1.0,
  cameraPreset,
}: Manometer3DViewportProps) {
  const probeGroupRef = useRef<THREE.Group>(null);
  const leftMeniscusRef = useRef<THREE.Mesh>(null);
  const rightMeniscusRef = useRef<THREE.Mesh>(null);
  const liquidMeshRef = useRef<THREE.Mesh>(null);

  // Scaled dimensions:
  // Tank is at X = -2.2, U-tube manometer is at X = 1.8
  // Max probe travel in 3D: y goes from 1.2 (surface) down to -1.0 (bottom, 30cm)
  const normDepth = Math.max(0, Math.min(1.0, probeDepthCm / 30.0));
  const targetProbeY = 1.0 - normDepth * 2.0;

  // Manometer displacement: Left column drops by deltaH/2, Right column rises by deltaH/2
  // Scale: 1 cm Hg delta_h = 0.08 units in 3D
  const hScale = Math.min(1.6, manometerDeltaHCm * 0.12);

  // Physical 2nd-Order Underdamped Transient Relaxation for Mercury Column:
  // m * d2h/dt2 + c * dh/dt + k * (h - target_h) = 0
  const currentDeltaH = useRef<number>(0);
  const velocityDeltaH = useRef<number>(0);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta * timeScale);
    if (probeGroupRef.current) {
      // Smooth lerp to target depth with slight water ripple bobbing
      const ripple = isPlaying ? Math.sin(state.clock.elapsedTime * 2.5) * 0.015 : 0;
      probeGroupRef.current.position.y = THREE.MathUtils.lerp(
        probeGroupRef.current.position.y,
        targetProbeY + ripple,
        0.1
      );
    }

    if (isPlaying) {
      // Harmonic oscillator with natural frequency w_n = 7 rad/s, damping ratio zeta = 0.35
      const omegaN = 8.5;
      const zeta = 0.38;
      const displacement = currentDeltaH.current - hScale;
      const acceleration = -2 * zeta * omegaN * velocityDeltaH.current - Math.pow(omegaN, 2) * displacement;

      velocityDeltaH.current += acceleration * dt;
      currentDeltaH.current += velocityDeltaH.current * dt;
    } else {
      currentDeltaH.current = hScale;
    }

    const liveShift = currentDeltaH.current;

    if (leftMeniscusRef.current) {
      // Left limb drops under probe gauge pressure
      leftMeniscusRef.current.position.y = -0.1 - liveShift * 0.5;
      leftMeniscusRef.current.scale.y = Math.max(0.2, 1.0 - liveShift * 0.4);
    }
    if (rightMeniscusRef.current) {
      // Right limb rises under displaced mercury volume
      rightMeniscusRef.current.position.y = -0.1 + liveShift * 0.5;
      rightMeniscusRef.current.scale.y = Math.max(0.2, 1.0 + liveShift * 0.4);
    }
  });

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#0284c7"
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

        {/* ═══════════════════════════════════════════════════════════════════
            LEFT SIDE: LIQUID RESERVOIR BEAKER WITH DEPTH SCALE & PROBE
           ═══════════════════════════════════════════════════════════════════ */}
        <group position={[-2.2, -0.2, 0]}>
          {/* Glass Beaker Body */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 3.2, 48, 1, true]} />
            <meshPhysicalMaterial
              color="#ffffff"
              transmission={0.95}
              roughness={0.05}
              ior={1.48}
              transparent
              opacity={0.8}
            />
          </mesh>
          <mesh position={[0, -1.6, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 0.08, 48]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.2} roughness={0.3} />
          </mesh>

          {/* Liquid in Beaker */}
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[1.46, 1.46, 2.7, 48]} />
            <meshStandardMaterial
              color={fluidDensity > 1100 ? '#0284c7' : fluidDensity < 900 ? '#f59e0b' : '#38bdf8'}
              emissive={fluidDensity > 1100 ? '#0369a1' : '#0284c7'}
              emissiveIntensity={0.2}
              transparent
              opacity={0.65}
              roughness={0.1}
            />
          </mesh>

          {/* Centimeter Depth Scale on Beaker Wall */}
          {Array.from({ length: 7 }).map((_, i) => (
            <group key={i} position={[0, -1.2 + i * 0.4, 1.51]}>
              <mesh>
                <boxGeometry args={[0.35, 0.02, 0.01]} />
                <meshBasicMaterial color="#1e293b" />
              </mesh>
            </group>
          ))}

          {/* IMMERSIBLE THISTLE FUNNEL PRESSURE PROBE */}
          <group ref={probeGroupRef} position={[0, 1.0, 0]}>
            {/* Vertical Brass Stem Tube */}
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 2.4, 16]} />
              <meshStandardMaterial color="#c8a86a" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Thistle Funnel Flare Bell */}
            <mesh position={[0, 0, 0]}>
              <coneGeometry args={[0.55, 0.4, 24, 1, true]} />
              <meshStandardMaterial color="#c8a86a" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Flexible Rubber Membrane at bottom of funnel */}
            <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.55, 24]} />
              <meshStandardMaterial
                color="#f43f5e"
                roughness={0.6}
                bumpScale={0.05}
              />
            </mesh>
            {/* Hydrostatic Pressure Arrow at Membrane */}
            <mesh position={[0, -0.5, 0]}>
              <coneGeometry args={[0.12, 0.25, 16]} />
              <meshBasicMaterial color="#10b981" />
            </mesh>
          </group>
        </group>

        {/* ═══════════════════════════════════════════════════════════════════
            CONNECTING FLEXIBLE VINYL HOSE
           ═══════════════════════════════════════════════════════════════════ */}
        {/* Hose arches from top of probe stem across to U-tube manometer left leg */}
        <mesh position={[-0.2, 2.0, 0]}>
          <tubeGeometry
            args={[
              new THREE.CatmullRomCurve3([
                new THREE.Vector3(-2.2, 2.2, 0),
                new THREE.Vector3(-1.8, 2.5, 0),
                new THREE.Vector3(0.0, 2.4, 0),
                new THREE.Vector3(1.3, 2.2, 0),
              ]),
              32,
              0.035,
              8,
              false,
            ]}
          />
          <meshPhysicalMaterial
            color="#94a3b8"
            transparent
            opacity={0.6}
            roughness={0.2}
          />
        </mesh>

        {/* ═══════════════════════════════════════════════════════════════════
            RIGHT SIDE: TRUE U-TUBE MERCURY MANOMETER WITH WOODEN BACKBOARD
           ═══════════════════════════════════════════════════════════════════ */}
        <group position={[1.8, -0.2, 0]}>
          {/* Wooden / Clay Backboard Mount */}
          <mesh position={[0, 0.4, -0.12]} receiveShadow>
            <boxGeometry args={[1.8, 3.8, 0.16]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.05} />
          </mesh>

          {/* Millimeter Grid Backing Scale */}
          {Array.from({ length: 15 }).map((_, i) => (
            <mesh key={i} position={[0, -1.2 + i * 0.22, -0.03]}>
              <boxGeometry args={[1.5, 0.012, 0.01]} />
              <meshBasicMaterial color="#cbd5e1" />
            </mesh>
          ))}
          {/* Zero Level Reference Line */}
          <mesh position={[0, 0.2, -0.02]}>
            <boxGeometry args={[1.55, 0.025, 0.01]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>

          {/* ── U-TUBE GLASS ASSEMBLY ── */}
          {/* Left Vertical Glass Leg (connected to probe) */}
          <mesh position={[-0.45, 0.6, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 3.0, 24, 1, true]} />
            <meshPhysicalMaterial color="#ffffff" transmission={0.95} transparent opacity={0.65} roughness={0.05} />
          </mesh>
          {/* Right Vertical Glass Leg (open to atmosphere) */}
          <mesh position={[0.45, 0.6, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 3.0, 24, 1, true]} />
            <meshPhysicalMaterial color="#ffffff" transmission={0.95} transparent opacity={0.65} roughness={0.05} />
          </mesh>
          {/* Bottom U-Bend Arch Glass */}
          <mesh position={[0, -0.9, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.45, 0.08, 16, 32, Math.PI]} />
            <meshPhysicalMaterial color="#ffffff" transmission={0.95} transparent opacity={0.65} roughness={0.05} />
          </mesh>

          {/* ── HIGH DENSITY MERCURY / MANOMETER LIQUID (SILVER-GRAY METALLIC) ── */}
          {/* Bottom U-bend mercury fill */}
          <mesh position={[0, -0.9, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.45, 0.07, 16, 32, Math.PI]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.1} />
          </mesh>

          {/* Left Column (Pushed DOWN by gauge pressure: 0.2 - hScale/2) */}
          <mesh position={[-0.45, -0.35 - hScale * 0.25, 0]}>
            <cylinderGeometry args={[0.07, 0.07, Math.max(0.1, 1.1 - hScale * 0.5), 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.1} />
          </mesh>
          {/* Left Meniscus Marker */}
          <mesh position={[-0.45, 0.2 - hScale * 0.5, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.04, 16]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>

          {/* Right Column (Pushed UP by pressure: 0.2 + hScale/2) */}
          <mesh position={[0.45, -0.35 + hScale * 0.25, 0]}>
            <cylinderGeometry args={[0.07, 0.07, Math.max(0.1, 1.1 + hScale * 0.5), 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.1} />
          </mesh>
          {/* Right Meniscus Marker */}
          <mesh position={[0.45, 0.2 + hScale * 0.5, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.04, 16]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>

          {/* Height Difference delta_h Bracket Line */}
          <group position={[0.7, 0.2, 0]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, Math.max(0.05, hScale), 8]} />
              <meshBasicMaterial color="#f59e0b" />
            </mesh>
            <mesh position={[0.15, 0, 0]}>
              <boxGeometry args={[0.1, 0.02, 0.01]} />
              <meshBasicMaterial color="#f59e0b" />
            </mesh>
          </group>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
