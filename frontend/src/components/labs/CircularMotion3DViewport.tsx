'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface CircularMotion3DViewportProps {
  radiusM: number;
  angularVelRadS: number;
  bobMassKg: number;
  centripetalForceN: number;
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function CircularMotion3DViewport({
  radiusM,
  angularVelRadS,
  bobMassKg,
  centripetalForceN,
  showVectors,
  cameraPreset,
}: CircularMotion3DViewportProps) {
  const armGroupRef = useRef<THREE.Group>(null);
  const velArrowRef = useRef<THREE.ArrowHelper>(null);
  const fcArrowRef = useRef<THREE.ArrowHelper>(null);
  const angleRef = useRef(0);

  useFrame((_, delta) => {
    angleRef.current += angularVelRadS * delta;
    if (armGroupRef.current) {
      armGroupRef.current.rotation.y = angleRef.current;
    }
    if (!showVectors) return;
    const angle = angleRef.current;
    const bobX = radiusM * Math.cos(angle);
    const bobZ = radiusM * Math.sin(angle);
    if (velArrowRef.current) {
      const velDir = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
      const speed = radiusM * angularVelRadS;
      velArrowRef.current.position.set(bobX, 0.5, bobZ);
      velArrowRef.current.setDirection(velDir.normalize());
      velArrowRef.current.setLength(Math.min(2.5, speed * 0.15), 0.2, 0.08);
    }
    if (fcArrowRef.current) {
      const inDir = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle));
      const fcScale = Math.min(2.5, centripetalForceN * 0.02);
      fcArrowRef.current.position.set(bobX, 0.5, bobZ);
      fcArrowRef.current.setDirection(inDir.normalize());
      fcArrowRef.current.setLength(Math.max(0.3, fcScale), 0.2, 0.08);
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#e8eaf6', 20, 40]} />
      <ambientLight intensity={1.2} color="#f0f4ff" />
      <directionalLight position={[6, 10, 8]} intensity={1.5} castShadow color="#ffffff" />
      <pointLight position={[0, 3, 0]} intensity={0.8} color="#c8d8ff" distance={10} />
      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping dampingFactor={0.05} minDistance={2} maxDistance={20}
      />
      <gridHelper args={[20, 20, '#c0c5d8', '#d0d4e8']} position={[0, -0.05, 0]} />
      {/* Orbit trail ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[radiusM - 0.03, radiusM + 0.03, 128]} />
        <meshBasicMaterial color="#5b8dee" transparent opacity={0.5} />
      </mesh>
      {/* Central axis */}
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 1.5, 24]} />
        <meshStandardMaterial color="#8fa8c8" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Turntable base */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[0.6, 0.65, 0.12, 32]} />
        <meshStandardMaterial color="#c8d4e4" metalness={0.4} roughness={0.4} />
      </mesh>
      {/* Rotating arm */}
      <group ref={armGroupRef} position={[0, 0.5, 0]}>
        <mesh position={[radiusM / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, radiusM, 16]} />
          <meshStandardMaterial color="#c8c8d8" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[radiusM, 0, 0]} castShadow>
          <sphereGeometry args={[Math.min(0.4, 0.15 + bobMassKg * 0.08), 32, 32]} />
          <meshStandardMaterial color="#5b8dee" roughness={0.3} metalness={0.1} />
        </mesh>
      </group>
      {/* Velocity vector (green tangent) */}
      {showVectors && (
        <primitive
          ref={velArrowRef}
          object={new THREE.ArrowHelper(new THREE.Vector3(0,0,1), new THREE.Vector3(radiusM,0.5,0), 1.0, 0x22c55e, 0.22, 0.09)}
        />
      )}
      {/* Centripetal force vector (red inward) */}
      {showVectors && (
        <primitive
          ref={fcArrowRef}
          object={new THREE.ArrowHelper(new THREE.Vector3(-1,0,0), new THREE.Vector3(radiusM,0.5,0), 1.0, 0xf87171, 0.22, 0.09)}
        />
      )}
    </>
  );
}
