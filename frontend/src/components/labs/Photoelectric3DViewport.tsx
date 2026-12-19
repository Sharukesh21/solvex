'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Photoelectric3DViewportProps {
  wavelengthNm: number;
  stoppingVoltageV: number;
  currentUa: number;
  hasEmission: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Photoelectric3DViewport({
  wavelengthNm,
  stoppingVoltageV,
  currentUa,
  hasEmission,
  cameraPreset,
}: Photoelectric3DViewportProps) {
  const timeRef = useRef(0);
  const electronsRef = useRef<THREE.InstancedMesh>(null);
  const photonParticleRef = useRef<THREE.Mesh>(null);
  const dummy = React.useMemo(() => new THREE.Object3D(), []);

  const lightColor = React.useMemo(() => {
    if (wavelengthNm < 380) return '#c084fc'; // UV violet
    if (wavelengthNm < 450) return '#818cf8'; // Violet/Blue
    if (wavelengthNm < 500) return '#38bdf8'; // Cyan
    if (wavelengthNm < 570) return '#4ade80'; // Green
    if (wavelengthNm < 590) return '#facc15'; // Yellow
    if (wavelengthNm < 650) return '#fb923c'; // Orange
    return '#f87171'; // Red
  }, [wavelengthNm]);

  const electronCount = 12;

  useFrame((_, delta) => {
    timeRef.current += delta;
    const t = timeRef.current;

    // Photon particle traveling along incident beam (from upper-left to cathode)
    if (photonParticleRef.current) {
      const phase = (t * 1.5) % 1;
      photonParticleRef.current.position.set(-2.4 + phase * 2.0, 1.2 - phase * 1.5, 0);
    }

    // Animate electrons flying from cathode to anode when emission is active
    if (electronsRef.current && hasEmission) {
      const speed = Math.min(2.0, 0.5 + currentUa * 0.1);
      for (let i = 0; i < electronCount; i++) {
        const phase = ((i / electronCount + t * speed * 0.2) % 1 + 1) % 1;
        const ex = -0.9 + phase * 1.8;
        const ey = (Math.random() - 0.5) * 0.3;
        dummy.position.set(ex, ey, 0);
        dummy.scale.setScalar(0.055);
        dummy.updateMatrix();
        electronsRef.current.setMatrixAt(i, dummy.matrix);
      }
      electronsRef.current.instanceMatrix.needsUpdate = true;
    } else if (electronsRef.current) {
      // Hide electrons when no emission
      for (let i = 0; i < electronCount; i++) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        electronsRef.current.setMatrixAt(i, dummy.matrix);
      }
      electronsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#eceef8', 12, 28]} />

      <ambientLight intensity={1.3} color="#f4f6ff" />
      <directionalLight position={[5, 10, 6]} intensity={1.3} castShadow />
      <pointLight position={[-1, 1, 1]} intensity={1.0} color={lightColor} distance={6} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping dampingFactor={0.05} minDistance={2} maxDistance={15}
      />

      <gridHelper args={[16, 16, '#c8cce0', '#d8dcea']} position={[0, -2.5, 0]} />

      {/* Vacuum photocell glass bulb */}
      <mesh>
        <sphereGeometry args={[2.0, 32, 32]} />
        <meshPhysicalMaterial
          color="#d8e8f8"
          transmission={0.9}
          transparent opacity={0.35}
          roughness={0.03}
          ior={1.46}
        />
      </mesh>

      {/* Photocathode (emitter plate) — left */}
      <mesh position={[-0.9, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.08, 32]} />
        <meshStandardMaterial color="#c8c0a8" metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Anode collector ring — right */}
      <mesh position={[0.9, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.65, 0.88, 32]} />
        <meshStandardMaterial color="#f8d070" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Incident monochromatic photon beam */}
      <mesh position={[-2.4, 1.2, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.038, 0.038, 3.2, 16]} />
        <meshBasicMaterial color={lightColor} transparent opacity={0.8} />
      </mesh>

      {/* Animated photon particle */}
      <mesh ref={photonParticleRef}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial color="#fffde0" />
      </mesh>

      {/* Animated photoelectron stream */}
      <instancedMesh ref={electronsRef} args={[undefined, undefined, electronCount]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#fde047" />
      </instancedMesh>

      {/* Connection wires */}
      <mesh position={[-0.9, -1.5, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.0, 8]} />
        <meshBasicMaterial color="#888898" />
      </mesh>
      <mesh position={[0.9, -1.5, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.0, 8]} />
        <meshBasicMaterial color="#888898" />
      </mesh>
    </>
  );
}
