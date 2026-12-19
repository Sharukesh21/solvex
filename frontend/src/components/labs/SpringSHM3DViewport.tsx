'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface SpringSHM3DViewportProps {
  displacementY: number; // m — driven by parent RK4 loop at 60fps
  springLength: number;  // m — natural spring length
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function SpringSHM3DViewport({ displacementY, springLength, cameraPreset }: SpringSHM3DViewportProps) {
  const turns = 14;
  const radius = 0.22;
  const currentTotalLen = Math.max(0.4, springLength + displacementY);

  const points = React.useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const count = 200;
    for (let i = 0; i <= count; i++) {
      const frac = i / count;
      const angle = frac * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(radius * Math.cos(angle), -frac * currentTotalLen, radius * Math.sin(angle)));
    }
    return pts;
  }, [currentTotalLen]);

  const curveGeometry = React.useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 200, 0.018, 8, false);
  }, [points]);

  // Oscillation glow color based on displacement magnitude
  const glowIntensity = Math.min(1.0, Math.abs(displacementY) / springLength);

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#eceef8', 15, 35]} />

      <ambientLight intensity={1.3} color="#f4f6ff" />
      <directionalLight position={[5, 10, 6]} intensity={1.4} castShadow color="#ffffff" />
      <pointLight position={[0, -currentTotalLen - 0.5, 1]} intensity={0.8} color="#f59e0b" distance={5} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping dampingFactor={0.05} minDistance={2} maxDistance={15}
      />

      <gridHelper args={[16, 16, '#c8cce0', '#d8dcea']} position={[0, -4.5, 0]} />

      {/* Ceiling beam */}
      <mesh position={[0, 2.1, 0]}>
        <boxGeometry args={[2.8, 0.22, 1.2]} />
        <meshStandardMaterial color="#c8d4e4" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* Attachment hook */}
      <mesh position={[0, 1.98, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 16]} />
        <meshStandardMaterial color="#9fa8ba" metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Spring helix — copper-colored */}
      <group position={[0, 1.88, 0]}>
        <mesh geometry={curveGeometry}>
          <meshStandardMaterial color="#c8853a" metalness={0.8} roughness={0.15} />
        </mesh>

        {/* Oscillating bob mass — clay blue */}
        <group position={[0, -currentTotalLen, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.65, 32]} />
            <meshStandardMaterial color="#5b8dee" roughness={0.3} metalness={0.1} />
          </mesh>
          {/* Displacement indicator ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.39, 0.46, 32]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.5 + 0.5 * glowIntensity} />
          </mesh>
          {/* Equilibrium rest line */}
          <mesh position={[0, springLength, 0]}>
            <boxGeometry args={[0.8, 0.012, 0.8]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.4} />
          </mesh>
        </group>
      </group>
    </>
  );
}
