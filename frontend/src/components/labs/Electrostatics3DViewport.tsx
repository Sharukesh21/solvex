'use client';

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls, Text } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Electrostatics3DViewportProps {
  q1: number; // microCoulombs
  q2: number; // microCoulombs
  distance: number; // meters
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

function CurvedFieldLine({
  start,
  end,
  curvature,
  color,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  curvature: THREE.Vector3;
  color: string;
}) {
  const curve = useMemo(
    () => new THREE.QuadraticBezierCurve3(start, curvature, end),
    [start, curvature, end]
  );

  return (
    <mesh>
      <tubeGeometry args={[curve, 48, 0.022, 12, false]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.2}
        roughness={0.15}
        metalness={0.5}
      />
    </mesh>
  );
}

export function Electrostatics3DViewport({
  q1,
  q2,
  distance,
  showVectors,
  cameraPreset,
}: Electrostatics3DViewportProps) {
  const halfDist = distance / 2;
  const pos1 = useMemo(() => new THREE.Vector3(-halfDist, 0, 0), [halfDist]);
  const pos2 = useMemo(() => new THREE.Vector3(halfDist, 0, 0), [halfDist]);

  const isOpposite = (q1 > 0 && q2 < 0) || (q1 < 0 && q2 > 0);
  const isAttractive = q1 * q2 < 0;

  // Generate symmetrical 3D electric field line tubes matching 25.png
  const fieldLines = useMemo(() => {
    const lines = [];
    const count = 18;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const arcRadius = distance * 0.45;
      const height = Math.sin(angle) * arcRadius;
      const depth = Math.cos(angle) * arcRadius;

      if (isOpposite) {
        // Closed field lines from positive to negative charge (cyan to pink glow gradient)
        const fromPos = q1 > 0 ? pos1 : pos2;
        const toPos = q1 > 0 ? pos2 : pos1;
        const mid = new THREE.Vector3(0, height, depth);
        lines.push({
          start: fromPos,
          end: toPos,
          curvature: mid,
          color: i % 2 === 0 ? '#38bdf8' : '#f472b6',
        });
      } else {
        // Repulsive field lines bending away
        const mid1 = new THREE.Vector3(-halfDist * 0.5, height * 1.5, depth * 1.5);
        const end1 = new THREE.Vector3(-halfDist * 1.8, height * 2.2, depth * 2.2);
        lines.push({
          start: pos1,
          end: end1,
          curvature: mid1,
          color: q1 > 0 ? '#38bdf8' : '#f472b6',
        });

        const mid2 = new THREE.Vector3(halfDist * 0.5, height * 1.5, depth * 1.5);
        const end2 = new THREE.Vector3(halfDist * 1.8, height * 2.2, depth * 2.2);
        lines.push({
          start: pos2,
          end: end2,
          curvature: mid2,
          color: q2 > 0 ? '#38bdf8' : '#f472b6',
        });
      }
    }
    return lines;
  }, [q1, q2, distance, halfDist, isOpposite, pos1, pos2]);

  return (
    <>
      {/* Clean Studio Stage with Light Theme */}
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#f1f2fa', 14, 38]} />

      <ambientLight intensity={1.8} />
      <directionalLight position={[6, 10, 8]} intensity={2.2} />

      {/* Point lights on the positive and negative terminals */}
      <pointLight
        position={pos1.toArray()}
        intensity={2.8}
        color={q1 >= 0 ? '#38bdf8' : '#f472b6'}
        distance={8}
      />
      <pointLight
        position={pos2.toArray()}
        intensity={2.8}
        color={q2 >= 0 ? '#38bdf8' : '#f472b6'}
        distance={8}
      />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping
        dampingFactor={0.05}
        minDistance={2}
        maxDistance={25}
      />

      {/* Laboratory Stage Bench Grid */}
      <mesh position={[0, -2.05, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#e9ebf7" roughness={0.6} metalness={0.05} />
      </mesh>
      <gridHelper args={[20, 20, '#d8dcf0', '#e3e6f5']} position={[0, -2, 0]} />

      {/* Circular Studio Pedestal Platform */}
      <mesh position={[0, -1.98, 0]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.4, 0.22, 64]} />
        <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.15} />
      </mesh>
      <mesh position={[0, -1.86, 0]}>
        <torusGeometry args={[3.22, 0.03, 16, 64]} />
        <meshBasicMaterial color="#a855f7" />
      </mesh>

      {/* POSITIVE CHARGED TERMINAL SPHERE & POST (CYAN GLOW, MATCHING 25.PNG) */}
      <group position={pos1.toArray()}>
        <mesh castShadow>
          <sphereGeometry args={[0.38, 64, 64]} />
          <meshStandardMaterial
            color={q1 >= 0 ? '#38bdf8' : '#f472b6'}
            emissive={q1 >= 0 ? '#38bdf8' : '#f472b6'}
            emissiveIntensity={0.9}
            metalness={0.8}
            roughness={0.12}
          />
        </mesh>
        {/* Sign Label */}
        <Text
          position={[0, 0, 0.4]}
          fontSize={0.28}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {q1 >= 0 ? '+' : '−'}
        </Text>
        {/* Metallic Collar & Stand */}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1.8, 32]} />
          <meshStandardMaterial color="#e9d5ff" metalness={0.9} roughness={0.15} />
        </mesh>
        <mesh position={[0, -1.8, 0]}>
          <cylinderGeometry args={[0.24, 0.28, 0.3, 32]} />
          <meshStandardMaterial color="#a855f7" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>

      {/* NEGATIVE CHARGED TERMINAL SPHERE & POST (PINK GLOW, MATCHING 25.PNG) */}
      <group position={pos2.toArray()}>
        <mesh castShadow>
          <sphereGeometry args={[0.38, 64, 64]} />
          <meshStandardMaterial
            color={q2 >= 0 ? '#38bdf8' : '#f472b6'}
            emissive={q2 >= 0 ? '#38bdf8' : '#f472b6'}
            emissiveIntensity={0.9}
            metalness={0.8}
            roughness={0.12}
          />
        </mesh>
        {/* Sign Label */}
        <Text
          position={[0, 0, 0.4]}
          fontSize={0.28}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {q2 >= 0 ? '+' : '−'}
        </Text>
        {/* Metallic Collar & Stand */}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1.8, 32]} />
          <meshStandardMaterial color="#e9d5ff" metalness={0.9} roughness={0.15} />
        </mesh>
        <mesh position={[0, -1.8, 0]}>
          <cylinderGeometry args={[0.24, 0.28, 0.3, 32]} />
          <meshStandardMaterial color="#a855f7" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>

      {/* VOLUMETRIC ELECTRIC FIELD TUBES */}
      {fieldLines.map((line, idx) => (
        <CurvedFieldLine
          key={idx}
          start={line.start}
          end={line.end}
          curvature={line.curvature}
          color={line.color}
        />
      ))}
    </>
  );
}
