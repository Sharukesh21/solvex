'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Motion3DViewportProps {
  positionX: number;
  velocity: number;
  acceleration: number;
  trackLength: number;
  inclineAngleDeg: number;
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Motion3DViewport({
  positionX,
  velocity,
  acceleration,
  trackLength,
  inclineAngleDeg,
  showVectors,
  cameraPreset,
}: Motion3DViewportProps) {
  const velArrowRef = useRef<THREE.ArrowHelper>(null);
  const accArrowRef = useRef<THREE.ArrowHelper>(null);
  const puckPos = new THREE.Vector3(positionX - trackLength / 2, 0.25, 0);

  // Incline rotation in radians
  const inclineRad = (inclineAngleDeg * Math.PI) / 180;

  useFrame(() => {
    if (showVectors) {
      if (velArrowRef.current) {
        const vDir = new THREE.Vector3(velocity >= 0 ? 1 : -1, 0, 0);
        velArrowRef.current.position.copy(puckPos);
        velArrowRef.current.setDirection(vDir);
        velArrowRef.current.setLength(Math.max(0.01, Math.min(2.5, Math.abs(velocity) * 0.25)), 0.15, 0.08);
      }

      if (accArrowRef.current) {
        const aDir = new THREE.Vector3(acceleration >= 0 ? 1 : -1, 0, 0);
        accArrowRef.current.position.copy(puckPos);
        accArrowRef.current.setDirection(aDir);
        accArrowRef.current.setLength(Math.max(0.01, Math.min(2.0, Math.abs(acceleration) * 0.3)), 0.15, 0.08);
      }
    }
  });

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#38bdf8"
        secondaryColor="#a855f7"
        glowColor="#00f5d4"
        stageRadius={5.2}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
          enableDamping
          dampingFactor={0.05}
          minDistance={3}
          maxDistance={25}
        />

        {/* ── KINEMATICS AIR TRACK & SPEED SENSORS ── */}
        <group rotation={[0, 0, -inclineRad]} position={[0, 0.2, 0]}>
          {/* Main Clean Track Bed Base */}
          <mesh receiveShadow position={[0, -0.15, 0]}>
            <boxGeometry args={[trackLength + 1.2, 0.24, 1.4]} />
            <meshStandardMaterial
              color="#fffdf7"
              roughness={0.3}
              metalness={0.15}
            />
          </mesh>

          {/* Precision Polished Stainless Steel Twin Guide Rails */}
          <mesh position={[0, 0.08, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, trackLength + 0.4, 24]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.96} roughness={0.08} />
          </mesh>
          <mesh position={[0, 0.08, -0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, trackLength + 0.4, 24]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.96} roughness={0.08} />
          </mesh>

          {/* Center Metric Grid Ticker */}
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[trackLength * 0.95, 0.02, 0.4]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.4}
              metalness={0.2}
            />
          </mesh>
          {Array.from({ length: 25 }).map((_, i) => (
            <mesh key={i} position={[-trackLength / 2 + (i * trackLength) / 24, 0.025, 0]}>
              <boxGeometry args={[0.02, 0.01, i % 5 === 0 ? 0.3 : 0.15]} />
              <meshBasicMaterial color={i % 5 === 0 ? '#38bdf8' : '#a855f7'} />
            </mesh>
          ))}

          {/* Optical Photogate 1 with Arch Clamp (at 25% of track, matching 3.png) */}
          <group position={[-trackLength / 4, 0.45, 0]}>
            {/* Violet Clay Arch Frame */}
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.8, 1.1]} />
              <meshStandardMaterial color="#a855f7" metalness={0.4} roughness={0.25} />
            </mesh>
            {/* Laser Diode Emitter/Detector Sensor Heads */}
            <mesh position={[0, -0.2, 0.45]}>
              <cylinderGeometry args={[0.05, 0.05, 0.15, 16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            <mesh position={[0, -0.2, -0.45]}>
              <cylinderGeometry args={[0.05, 0.05, 0.15, 16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            {/* Active Optical Laser Beam (Cyan) */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.9, 8]} />
              <meshBasicMaterial color="#00f5d4" />
            </mesh>
          </group>

          {/* Optical Photogate 2 with Arch Clamp (at 75% of track) */}
          <group position={[trackLength / 4, 0.45, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.8, 1.1]} />
              <meshStandardMaterial color="#a855f7" metalness={0.4} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.2, 0.45]}>
              <cylinderGeometry args={[0.05, 0.05, 0.15, 16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            <mesh position={[0, -0.2, -0.45]}>
              <cylinderGeometry args={[0.05, 0.05, 0.15, 16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.9, 8]} />
              <meshBasicMaterial color="#00f5d4" />
            </mesh>
          </group>

          {/* Chrome & Pastel End Dampers */}
          <mesh position={[-trackLength / 2 - 0.45, 0.2, 0]} castShadow>
            <boxGeometry args={[0.25, 0.45, 1.1]} />
            <meshStandardMaterial color="#c084fc" metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh position={[trackLength / 2 + 0.45, 0.2, 0]} castShadow>
            <boxGeometry args={[0.25, 0.45, 1.1]} />
            <meshStandardMaterial color="#c084fc" metalness={0.4} roughness={0.3} />
          </mesh>

          {/* LOW-FRICTION MOVING GLIDER CART (MATCHING 3.PNG) */}
          <group position={[puckPos.x, 0.2, 0]}>
            {/* Aerodynamic Glider Chassis (Cyan & Violet Clay Body) */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.75, 0.22, 0.55]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.35}
                metalness={0.85}
                roughness={0.15}
              />
            </mesh>
            {/* Top Optical Interrupter Flag (cuts laser) */}
            <mesh position={[0, 0.28, 0]} castShadow>
              <boxGeometry args={[0.02, 0.35, 0.18]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.1} />
            </mesh>
            {/* Precision Micro-Wheels / Air Bearing Skids */}
            {[-0.24, 0.24].map((wx, i) => (
              <React.Fragment key={i}>
                <mesh position={[wx, -0.1, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
                  <meshStandardMaterial color="#e9d5ff" metalness={0.9} />
                </mesh>
                <mesh position={[wx, -0.1, -0.28]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
                  <meshStandardMaterial color="#e9d5ff" metalness={0.9} />
                </mesh>
              </React.Fragment>
            ))}
          </group>

          {/* REAL-TIME DYNAMIC VECTORS */}
          {showVectors && (
            <>
              {/* Velocity Vector (Cyan) */}
              <primitive
                object={
                  new THREE.ArrowHelper(
                    new THREE.Vector3(1, 0, 0),
                    new THREE.Vector3(0, 0, 0),
                    1,
                    0x00f5d4,
                    0.25,
                    0.12
                  )
                }
                ref={velArrowRef}
              />
              {/* Acceleration Vector (Amber/Rose) */}
              <primitive
                object={
                  new THREE.ArrowHelper(
                    new THREE.Vector3(1, 0, 0),
                    new THREE.Vector3(0, 0, 0),
                    1,
                    0xf43f5e,
                    0.25,
                    0.12
                  )
                }
                ref={accArrowRef}
              />
            </>
          )}
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
