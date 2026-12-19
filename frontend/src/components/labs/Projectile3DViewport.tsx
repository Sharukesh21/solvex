'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { ProjectilePoint } from '@/lib/physics/projectileEngine';

interface Projectile3DViewportProps {
  currentPoint: ProjectilePoint;
  trajectoryPoints: ProjectilePoint[];
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Projectile3DViewport({
  currentPoint,
  trajectoryPoints,
  showVectors,
  cameraPreset,
}: Projectile3DViewportProps) {
  const velArrowRef = useRef<THREE.ArrowHelper>(null);
  const accArrowRef = useRef<THREE.ArrowHelper>(null);

  // Trajectory line geometry from calculated points
  const linePoints = React.useMemo(() => {
    return trajectoryPoints.map((p) => new THREE.Vector3(p.x * 0.1, p.y * 0.1, 0));
  }, [trajectoryPoints]);

  const lineGeometry = React.useMemo(() => {
    const geom = new THREE.BufferGeometry();
    if (linePoints.length > 0) {
      geom.setFromPoints(linePoints);
    }
    return geom;
  }, [linePoints]);

  // Scaled 3D position of projectile
  const projX = currentPoint.x * 0.1;
  const projY = currentPoint.y * 0.1;
  const projPos = new THREE.Vector3(projX, projY, 0);

  useFrame(() => {
    if (showVectors) {
      if (velArrowRef.current) {
        const vDir = new THREE.Vector3(currentPoint.vx, currentPoint.vy, 0);
        const speed = currentPoint.speed;
        if (speed > 0.01) {
          velArrowRef.current.position.copy(projPos);
          velArrowRef.current.setDirection(vDir.normalize());
          velArrowRef.current.setLength(Math.min(2.5, speed * 0.05), 0.18, 0.08);
        }
      }

      if (accArrowRef.current) {
        const aDir = new THREE.Vector3(currentPoint.ax, currentPoint.ay, 0);
        const accMag = Math.sqrt(currentPoint.ax * currentPoint.ax + currentPoint.ay * currentPoint.ay);
        if (accMag > 0.01) {
          accArrowRef.current.position.copy(projPos);
          accArrowRef.current.setDirection(aDir.normalize());
          accArrowRef.current.setLength(Math.min(2.0, accMag * 0.08), 0.18, 0.08);
        }
      }
    }
  });

  return (
    <>
      {/* Light claymorphism background */}
      <color attach="background" args={['#f1f2fa']} />

      <ambientLight intensity={0.9} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping
        dampingFactor={0.05}
        minDistance={2}
        maxDistance={35}
        maxPolarAngle={Math.PI / 2 + 0.02}
      />

      {/* Light clay grid */}
      <gridHelper args={[35, 35, '#d0d4e0', '#c0c5d8']} position={[5, 0, 0]} />

      {/* Trajectory Arc — blue */}
      {linePoints.length > 1 && (
        <primitive
          object={
            new THREE.Line(
              lineGeometry,
              new THREE.LineBasicMaterial({ color: 0x5b8dee, linewidth: 2 })
            )
          }
        />
      )}

      {/* Launch Turret & Stand */}
      <group position={[0, 0, 0]}>
        {/* Base Pad */}
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.8, 1.0, 0.2, 32]} />
          <meshStandardMaterial color="#c8d4e8" metalness={0.1} roughness={0.6} />
        </mesh>
        {/* Pivot sphere */}
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.3, 32, 32]} />
          <meshStandardMaterial color="#c8d4e8" metalness={0.2} roughness={0.5} />
        </mesh>
        {/* Barrel */}
        <mesh position={[0.35, 0.65, 0]} rotation={[0, 0, -Math.PI / 4]}>
          <cylinderGeometry args={[0.1, 0.12, 0.9, 20]} />
          <meshStandardMaterial color="#8fa8c8" metalness={0.3} roughness={0.4} />
        </mesh>
      </group>

      {/* FLYING PROJECTILE SPHERE — red clay */}
      <group position={[projX, projY, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.2, 32, 32]} />
          <meshStandardMaterial color="#e8604a" metalness={0.1} roughness={0.5} />
        </mesh>
      </group>

      {/* DYNAMIC VECTORS */}
      {showVectors && (
        <>
          {/* Velocity Vector — green */}
          <primitive
            object={
              new THREE.ArrowHelper(
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 0, 0),
                1,
                0x22c55e,
                0.2,
                0.1
              )
            }
            ref={velArrowRef}
          />
          {/* Acceleration Vector — orange */}
          <primitive
            object={
              new THREE.ArrowHelper(
                new THREE.Vector3(0, -1, 0),
                new THREE.Vector3(0, 0, 0),
                1,
                0xf97316,
                0.2,
                0.1
              )
            }
            ref={accArrowRef}
          />
        </>
      )}
    </>
  );
}
