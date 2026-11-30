'use client';

import React from 'react';
import * as THREE from 'three';

interface StudioLaboratoryStageProps {
  accentColor?: string;
  secondaryColor?: string;
  glowColor?: string;
  stageRadius?: number;
  stageHeight?: number;
  children?: React.ReactNode;
}

export function StudioLaboratoryStage({
  accentColor = '#a855f7',
  secondaryColor = '#38bdf8',
  glowColor = '#f472b6',
  stageRadius = 3.6,
  stageHeight = 0.2,
  children,
}: StudioLaboratoryStageProps) {
  return (
    <>
      {/* ── Bright Clean Studio Background & Fog (Matches Light Clay Theme) ── */}
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#f1f2fa', 14, 38]} />

      {/* ── Crisp, Bright Studio Lighting ── */}
      <ambientLight intensity={1.8} color="#ffffff" />
      <directionalLight
        position={[8, 14, 10]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight
        position={[-8, 10, -6]}
        intensity={1.0}
        color="#ffffff"
      />
      {/* Soft color accents for subtle clay reflections */}
      <pointLight position={[-5, 4, 3]} intensity={1.2} color={secondaryColor} distance={15} />
      <pointLight position={[5, 4, 3]} intensity={1.2} color={accentColor} distance={15} />

      {/* ── Soft Clean Studio Floor Bench ── */}
      <mesh position={[0, -2.52, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#e9ebf7" roughness={0.6} metalness={0.05} />
      </mesh>
      <gridHelper args={[24, 24, '#d8dcf0', '#e3e6f5']} position={[0, -2.51, 0]} />

      {/* ── Minimalist Clean Claymorphic Pedestal Stage ── */}
      <group position={[0, -2.35, 0]}>
        {/* Soft rounded clay base disc */}
        <mesh position={[0, stageHeight / 2, 0]} receiveShadow>
          <cylinderGeometry args={[stageRadius, stageRadius + 0.15, stageHeight, 64]} />
          <meshStandardMaterial
            color="#fffdf7"
            roughness={0.25}
            metalness={0.15}
          />
        </mesh>
        {/* Subtle pastel trim ring */}
        <mesh position={[0, stageHeight + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[stageRadius * 0.94, stageRadius * 0.97, 64]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.45} />
        </mesh>
      </group>

      {/* ONLY THE EQUIPMENT CHILD ELEMENTS (NO extra jars, props, or background circles) */}
      {children}
    </>
  );
}
