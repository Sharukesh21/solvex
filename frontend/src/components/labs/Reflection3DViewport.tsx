'use client';

import React from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Reflection3DViewportProps {
  angleIncidentDeg: number;
  mirrorType?: 'plane' | 'concave' | 'convex';
  showNormals: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Reflection3DViewport({
  angleIncidentDeg,
  mirrorType = 'plane',
  showNormals,
  cameraPreset,
}: Reflection3DViewportProps) {
  // Incident angle in radians relative to normal (+Y axis)
  const thetaRad = (angleIncidentDeg * Math.PI) / 180;
  const rayLen = 5.2;

  // The laser is striking the mirror center at (0, 0, 0)
  // Mirror plane is horizontal on the XZ plane with normal along +Y
  // Incident ray starts at (-rayLen * sin(theta), rayLen * cos(theta), 0) and travels to (0,0,0)
  const incStartX = -rayLen * Math.sin(thetaRad);
  const incStartY = rayLen * Math.cos(thetaRad);

  // Reflected ray starts at (0,0,0) and travels to (+rayLen * sin(theta), rayLen * cos(theta), 0)
  const refEndX = rayLen * Math.sin(thetaRad);
  const refEndY = rayLen * Math.cos(thetaRad);

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#10b981"
        secondaryColor="#38bdf8"
        stageRadius={4.2}
      >
        <CinematicCameraRig preset={cameraPreset} />
        <OrbitControls
          makeDefault
          enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={15}
        />

        {/* ── OPTICAL BENCH MIRROR ASSEMBLY ALONE (NO EXTRA PROPS/JARS) ── */}
        <group position={[0, -0.2, 0]}>
          {/* Circular Precision Protractor Stage Turntable */}
          <mesh position={[0, -0.12, 0]} receiveShadow>
            <cylinderGeometry args={[3.4, 3.5, 0.2, 64]} />
            <meshStandardMaterial
              color="#fffdf7"
              roughness={0.25}
              metalness={0.2}
            />
          </mesh>

          {/* Angular Protractor Degree Radial Ticks on Turntable */}
          {Array.from({ length: 36 }).map((_, i) => {
            const rad = (i * 10 * Math.PI) / 180;
            const r1 = 2.4;
            const r2 = i % 9 === 0 ? 3.1 : 2.8;
            const x = Math.cos(rad) * ((r1 + r2) / 2);
            const z = Math.sin(rad) * ((r1 + r2) / 2);
            return (
              <mesh
                key={i}
                position={[x, 0.002, z]}
                rotation={[-Math.PI / 2, 0, -rad]}
              >
                <planeGeometry args={[0.02, r2 - r1]} />
                <meshBasicMaterial color={i % 9 === 0 ? '#10b981' : '#334155'} transparent opacity={0.65} />
              </mesh>
            );
          })}

          {/* FIRST-SURFACE OPTICAL PLANE MIRROR ON ROTATIONAL PIVOT */}
          <group position={[0, 0, 0]}>
            {/* Highly Polished High-Specular Chrome Mirror Strip */}
            <mesh receiveShadow position={[0, 0.45, 0]}>
              <boxGeometry args={[4.8, 0.9, 0.16]} />
              <meshStandardMaterial
                color="#f8fafc"
                metalness={0.98}
                roughness={0.02}
              />
            </mesh>
            {/* Mirror Pastel Clay Protective Casing Back */}
            <mesh position={[0, 0.45, -0.1]}>
              <boxGeometry args={[5.0, 0.96, 0.08]} />
              <meshStandardMaterial color="#c084fc" roughness={0.3} />
            </mesh>
            {/* Mirror Base Stand Pillar */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.3, 0.35, 0.3, 32]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.3} />
            </mesh>
          </group>

          {/* LASER DIODE EMITTER BOX (Rotates dynamically with incidence angle slider) */}
          <group position={[incStartX, incStartY, 0]} rotation={[0, 0, -thetaRad - Math.PI / 2]}>
            <mesh castShadow>
              <boxGeometry args={[0.7, 0.35, 0.35]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.08, 0.1, 0.15, 16]} />
              <meshStandardMaterial color="#10b981" />
            </mesh>
            {/* Laser status LED */}
            <mesh position={[-0.2, 0.18, 0]}>
              <sphereGeometry args={[0.04, 16, 16]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>

          {/* LASER RAY 1: INCIDENT BEAM (Striking from emitter to origin) */}
          <mesh
            position={[incStartX / 2, incStartY / 2, 0]}
            rotation={[0, 0, -thetaRad]}
          >
            <cylinderGeometry args={[0.03, 0.03, rayLen, 16]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={2.0}
            />
          </mesh>

          {/* LASER RAY 2: REFLECTED BEAM (Accurately reflecting at equal angle) */}
          <mesh
            position={[refEndX / 2, refEndY / 2, 0]}
            rotation={[0, 0, thetaRad]}
          >
            <cylinderGeometry args={[0.03, 0.03, rayLen, 16]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={2.0}
            />
          </mesh>

          {/* OPTICAL NORMAL AXIS LINE (Perpendicular to mirror surface) */}
          {showNormals && (
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 4.4, 8]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.8} />
            </mesh>
          )}

          {/* VOLUMETRIC SPECULAR HIT POINT SPARK ON MIRROR */}
          <mesh position={[0, 0.45, 0.09]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <pointLight position={[0, 0.45, 0.3]} intensity={2.2} color="#10b981" distance={3} />
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
