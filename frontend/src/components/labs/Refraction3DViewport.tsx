'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Refraction3DViewportProps {
  angleIncidentDeg: number;
  n1: number;
  n2: number;
  refractedAngleDeg: number | null;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Refraction3DViewport({ angleIncidentDeg, n1, n2, refractedAngleDeg, cameraPreset }: Refraction3DViewportProps) {
  const timeRef = useRef(0);
  const photonIncRef = useRef<THREE.Mesh>(null);
  const photonRefRef = useRef<THREE.Mesh>(null);

  const theta1Rad = (angleIncidentDeg * Math.PI) / 180;
  const rayLen = 4.5;
  const isTIR = refractedAngleDeg === null;
  const theta2Rad = refractedAngleDeg !== null ? (refractedAngleDeg * Math.PI) / 180 : 0;

  // Incident ray geometry: from top-left into origin [0,0,0]
  const incX = -rayLen * Math.sin(theta1Rad);
  const incY = rayLen * Math.cos(theta1Rad);

  // Refracted ray geometry: from origin into lower medium
  const refX = rayLen * Math.sin(theta2Rad);
  const refY = -rayLen * Math.cos(theta2Rad);

  // TIR reflected ray: same angle above interface on opposite side
  const tirX = rayLen * Math.sin(theta1Rad);
  const tirY = rayLen * Math.cos(theta1Rad);

  // Animate photon particles along the rays
  useFrame((_, delta) => {
    timeRef.current += delta;
    const phase = (timeRef.current * 1.2) % 1; // 0..1 along ray

    if (photonIncRef.current) {
      // Travel from (incX, incY) → (0, 0)
      photonIncRef.current.position.set(incX * (1 - phase), incY * (1 - phase), 0);
    }
    if (photonRefRef.current) {
      if (!isTIR) {
        photonRefRef.current.position.set(refX * phase, refY * phase, 0);
      } else {
        photonRefRef.current.position.set(tirX * phase, tirY * phase, 0);
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#eceef8', 12, 28]} />

      <ambientLight intensity={1.2} color="#f4f6ff" />
      <directionalLight position={[5, 10, 6]} intensity={1.3} castShadow color="#ffffff" />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping dampingFactor={0.05} minDistance={2} maxDistance={15}
      />

      <gridHelper args={[16, 16, '#c8cce0', '#d8dcea']} position={[0, -2.8, 0]} />

      {/* Glass block — lower medium (n2 > n1) */}
      <mesh position={[0, -1.3, 0]}>
        <boxGeometry args={[7.0, 2.6, 2.4]} />
        <meshPhysicalMaterial
          color="#b8ddf4"
          transmission={0.85}
          transparent opacity={0.55}
          roughness={0.04}
          ior={n2}
        />
      </mesh>

      {/* Medium labels */}
      <mesh position={[-3.0, 0.8, 0]}>
        <boxGeometry args={[0.08, 0.08, 0.08]} />
        <meshBasicMaterial color="#5b8dee" />
      </mesh>

      {/* Interface boundary line */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[7.1, 0.025, 2.5]} />
        <meshBasicMaterial color="#8ab0bf" />
      </mesh>

      {/* Normal (vertical dashed line) */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 4.2, 8]} />
        <meshBasicMaterial color="#9095a8" transparent opacity={0.6} />
      </mesh>

      {/* Incident beam (yellow-orange) */}
      <mesh position={[incX / 2, incY / 2, 0]} rotation={[0, 0, -theta1Rad]}>
        <cylinderGeometry args={[0.025, 0.025, rayLen, 16]} />
        <meshBasicMaterial color="#f8c43a" />
      </mesh>

      {/* Refracted beam (purple) or TIR reflected beam (orange-red) */}
      {!isTIR ? (
        <mesh position={[refX / 2, refY / 2, 0]} rotation={[0, 0, -theta2Rad]}>
          <cylinderGeometry args={[0.025, 0.025, rayLen, 16]} />
          <meshBasicMaterial color="#9b59f5" />
        </mesh>
      ) : (
        <mesh position={[tirX / 2, tirY / 2, 0]} rotation={[0, 0, theta1Rad]}>
          <cylinderGeometry args={[0.025, 0.025, rayLen, 16]} />
          <meshBasicMaterial color="#f97316" />
        </mesh>
      )}

      {/* Photon particle on incident ray */}
      <mesh ref={photonIncRef}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#ffe066" />
      </mesh>

      {/* Photon particle on refracted/TIR ray */}
      <mesh ref={photonRefRef}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color={isTIR ? '#f97316' : '#9b59f5'} />
      </mesh>

      {/* Angle arc indicators */}
      <mesh position={[0, 0.1, 0]} rotation={[0, 0, -theta1Rad / 2]}>
        <torusGeometry args={[0.6, 0.015, 8, 32, theta1Rad]} />
        <meshBasicMaterial color="#f8c43a" transparent opacity={0.7} />
      </mesh>
    </>
  );
}
