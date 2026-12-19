'use client';

import React, { useRef, useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface SphericalMirrors3DViewportProps {
  mirrorType: 'concave' | 'convex';
  focalLengthCm: number; // positive magnitude (e.g. 15 cm)
  objectDistanceCm: number; // magnitude u > 0 (e.g. 30 cm)
  objectHeightCm: number; // h_o (e.g. 5 cm)
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
  onObjectDistanceChange?: (newU: number) => void;
}

/** Builds a THREE.Line from an array of Vector3 points */
function useLine(
  points: THREE.Vector3[],
  color: number
): THREE.Line {
  return useMemo(() => {
    const geom = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
    return new THREE.Line(geom, mat);
  }, [points, color]);
}

export function SphericalMirrors3DViewport({
  mirrorType,
  focalLengthCm,
  objectDistanceCm,
  objectHeightCm,
  cameraPreset,
  onObjectDistanceChange,
}: SphericalMirrors3DViewportProps) {
  // Sign convention (Cartesian):
  // Optical center at [0, 0, 0]. Light travels right → left (from -X side).
  const u = -Math.abs(objectDistanceCm);
  const f = mirrorType === 'concave' ? -Math.abs(focalLengthCm) : Math.abs(focalLengthCm);

  // Mirror formula: 1/v + 1/u = 1/f
  const v = u - f !== 0 ? (u * f) / (u - f) : -9999;
  const magnification = u !== 0 ? -v / u : 1;
  const imageHeightCm = objectHeightCm * magnification;

  // Scale: 1 Three.js unit = 5 cm
  const scale = 0.2;
  const objX = u * scale;
  const objH = objectHeightCm * scale;
  const imgX = v * scale;
  const imgH = imageHeightCm * scale;
  const focalX = f * scale;
  const centerOfCurvX = 2 * f * scale;

  const isVirtual = v > 0;
  const isImageAtInfinity = Math.abs(u - f) < 0.2;

  const [isDragging, setIsDragging] = useState(false);
  const benchRef = useRef<THREE.Mesh>(null);

  // Live prop refs (for any useFrame-driven future animations)
  const objXRef = useRef(objX);
  const objHRef = useRef(objH);
  useEffect(() => {
    objXRef.current = objX;
    objHRef.current = objH;
  }, [objX, objH]);

  const handlePointerDown = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setIsDragging(true);
  };
  const handlePointerUp = () => setIsDragging(false);
  const handlePointerMove = (e: { stopPropagation: () => void; point: THREE.Vector3 }) => {
    if (!isDragging || !onObjectDistanceChange) return;
    e.stopPropagation();
    const worldPoint = e.point;
    const newU = Math.max(5, Math.min(80, -worldPoint.x / scale));
    onObjectDistanceChange(newU);
  };

  // Ray 1: parallel to axis → reflects through F
  const ray1Points = useMemo(
    () => [
      new THREE.Vector3(objX, 0.8 + objH, 0),
      new THREE.Vector3(0, 0.8 + objH, 0),
      ...(isImageAtInfinity ? [] : [new THREE.Vector3(imgX, 0.8 + imgH, 0)]),
    ],
    [objX, objH, imgX, imgH, isImageAtInfinity]
  );

  // Ray 2: through pole P → reflects symmetrically
  const ray2Points = useMemo(
    () => [
      new THREE.Vector3(objX, 0.8 + objH, 0),
      new THREE.Vector3(0, 0.8, 0),
      ...(isImageAtInfinity ? [] : [new THREE.Vector3(imgX, 0.8 + imgH, 0)]),
    ],
    [objX, objH, imgX, imgH, isImageAtInfinity]
  );

  const ray1Line = useLine(ray1Points, 0x5b8dee);
  const ray2Line = useLine(ray2Points, 0xe8b06a);

  return (
    <group onPointerUp={handlePointerUp} onPointerMove={handlePointerMove}>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#f1f2fa', 18, 45]} />

      <ambientLight intensity={1.0} />
      <directionalLight position={[6, 12, 8]} intensity={1.2} castShadow />
      <pointLight position={[objX, objH + 0.5, 0]} intensity={0.9} color="#f59e0b" distance={8} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={!isDragging && (cameraPreset === 'orbit' || (cameraPreset as string) === 'free')}
        enableDamping
        dampingFactor={0.05}
        minDistance={3}
        maxDistance={28}
      />

      {/* LIGHT BENCH FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#e8eaf2" roughness={0.9} />
      </mesh>

      {/* OPTICAL BENCH RAIL */}
      <mesh ref={benchRef} position={[0, -0.2, 0]}>
        <boxGeometry args={[20, 0.2, 2.0]} />
        <meshStandardMaterial color="#fffdf7" roughness={0.5} metalness={0.05} />
      </mesh>

      {/* SCALE MARKINGS */}
      <mesh position={[0, -0.08, 0.8]}>
        <boxGeometry args={[19.6, 0.04, 0.2]} />
        <meshStandardMaterial color="#e0e4f0" roughness={0.6} />
      </mesh>

      {/* PRINCIPAL OPTICAL AXIS */}
      <mesh position={[0, 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, 19, 8]} />
        <meshBasicMaterial color="#5b8dee" transparent opacity={0.35} />
      </mesh>

      {/* SPHERICAL MIRROR AT POLE */}
      <group position={[0, 0.8, 0]}>
        <mesh rotation={[0, mirrorType === 'concave' ? Math.PI : 0, 0]}>
          <sphereGeometry args={[1.6, 32, 16, 0, Math.PI * 2, 0, 0.45]} />
          <meshStandardMaterial
            color="#dde4f0"
            metalness={0.85}
            roughness={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Mounting post */}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 1.8, 16]} />
          <meshStandardMaterial color="#c8d0d4" roughness={0.5} />
        </mesh>
        {/* Pole marker */}
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshBasicMaterial color="#5b8dee" />
        </mesh>
      </group>

      {/* FOCAL POINT (F) MARKER */}
      <group position={[focalX, 0.8, 0]}>
        <mesh>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
      </group>

      {/* CENTER OF CURVATURE (C) MARKER */}
      <group position={[centerOfCurvX, 0.8, 0]}>
        <mesh>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#a855f7" />
        </mesh>
      </group>

      {/* DRAGGABLE OBJECT (CANDLE / ARROW) */}
      <group position={[objX, 0.8, 0]} onPointerDown={handlePointerDown}>
        <mesh position={[0, objH / 2, 0]}>
          <cylinderGeometry args={[0.08, 0.08, objH, 16]} />
          <meshStandardMaterial
            color="#5b8dee"
            emissive={isDragging ? '#5b8dee' : '#8ab4f8'}
            emissiveIntensity={isDragging ? 0.8 : 0.2}
            roughness={0.3}
          />
        </mesh>
        {/* Candle flame */}
        <mesh position={[0, objH + 0.12, 0]}>
          <coneGeometry args={[0.08, 0.25, 16]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        {/* Bench slider */}
        <mesh position={[0, -0.85, 0]}>
          <boxGeometry args={[0.6, 0.3, 0.8]} />
          <meshStandardMaterial color="#c8d0d4" roughness={0.4} />
        </mesh>
      </group>

      {/* FORMED IMAGE (REAL OR VIRTUAL) */}
      {!isImageAtInfinity && (
        <group position={[imgX, 0.8, 0]}>
          <mesh position={[0, imgH / 2, 0]}>
            <cylinderGeometry args={[0.06, 0.06, Math.abs(imgH), 16]} />
            <meshStandardMaterial
              color={isVirtual ? '#a855f7' : '#10b981'}
              emissive={isVirtual ? '#a855f7' : '#10b981'}
              emissiveIntensity={0.5}
              transparent
              opacity={isVirtual ? 0.60 : 0.88}
            />
          </mesh>
          <mesh
            position={[0, imgH + (imgH >= 0 ? 0.1 : -0.1), 0]}
            rotation={[0, 0, imgH < 0 ? Math.PI : 0]}
          >
            <coneGeometry args={[0.06, 0.2, 16]} />
            <meshBasicMaterial
              color={isVirtual ? '#c084fc' : '#34d399'}
              transparent
              opacity={0.85}
            />
          </mesh>
        </group>
      )}

      {/* RAY DIAGRAM — updated per mirror formula */}
      <primitive object={ray1Line} />
      <primitive object={ray2Line} />
    </group>
  );
}
