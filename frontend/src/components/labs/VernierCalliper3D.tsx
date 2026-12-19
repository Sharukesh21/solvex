'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls, Text } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useDrag } from '@use-gesture/react';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface VernierCalliper3DProps {
  measuredWidthMm: number; // 0 to 50 mm
  mainScaleReading: number;
  vernierCoincidence: number;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
  onMeasureChange?: (newWidthMm: number) => void;
}

export function VernierCalliper3D({
  measuredWidthMm,
  mainScaleReading,
  vernierCoincidence,
  cameraPreset,
  onMeasureChange,
}: VernierCalliper3DProps) {
  // Scale factor: 1 unit in 3D = 5 mm
  const scale = 0.18;
  const slideDistance = Math.max(0.01, measuredWidthMm * scale);
  const frameLength = 11.0;

  const { size, viewport } = useThree();
  const startWidthRef = useRef<number>(measuredWidthMm);

  // 3D Pointer Dragging using @use-gesture/react
  const bind = useDrag(
    ({ first, movement: [mx] }) => {
      if (first) {
        startWidthRef.current = measuredWidthMm;
      }
      // Convert screen pixels to Three.js viewport units
      const unitsPerPixel = viewport.width / Math.max(1, size.width);
      const deltaUnits = mx * unitsPerPixel;
      // Convert 3D delta units back to mm (1 unit = 1 / scale mm)
      const deltaMm = deltaUnits / scale;
      const targetMm = Math.max(0, Math.min(50, startWidthRef.current + deltaMm));
      if (onMeasureChange) {
        onMeasureChange(Number(targetMm.toFixed(2)));
      }
    },
    { pointer: { touch: true } }
  );

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#a855f7"
        secondaryColor="#38bdf8"
        stageRadius={3.8}
      >
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={18}
        />

        {/* ── VERNIER CALIPER MAIN ASSEMBLY ── */}
        <group position={[-frameLength / 4 + 0.3, 0.4, 0]}>
          {/* MAIN STAINLESS STEEL BEAM */}
          <mesh receiveShadow castShadow position={[frameLength / 2, 0, 0]}>
            <boxGeometry args={[frameLength, 0.65, 0.16]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.92}
              roughness={0.15}
            />
          </mesh>

          {/* Mint-Green Clay Top Accent Strip */}
          <mesh position={[frameLength / 2, 0.34, 0.04]}>
            <boxGeometry args={[frameLength * 0.96, 0.06, 0.1]} />
            <meshStandardMaterial
              color="#86efac"
              roughness={0.3}
              metalness={0.15}
            />
          </mesh>

          {/* FIXED LEFT JAW */}
          <mesh position={[0, -1.0, 0]} castShadow>
            <boxGeometry args={[0.55, 1.8, 0.18]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.92}
              roughness={0.14}
            />
          </mesh>
          {/* Upper inside-measurement horn (left) */}
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[0.3, 0.85, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.14} />
          </mesh>

          {/* LASER-ETCHED MILLIMETER DIVISION TICKS */}
          {Array.from({ length: 30 }).map((_, i) => {
            const x = i * 1.8 * scale;
            const isMajor = i % 5 === 0;
            return (
              <group key={i} position={[x, 0, 0.085]}>
                <mesh position={[0, isMajor ? 0.08 : 0.15, 0]}>
                  <boxGeometry args={[0.018, isMajor ? 0.32 : 0.18, 0.01]} />
                  <meshBasicMaterial color={isMajor ? '#0f172a' : '#64748b'} />
                </mesh>
                {isMajor && (
                  <Text
                    position={[0, -0.16, 0]}
                    fontSize={0.14}
                    color="#1e293b"
                    anchorX="center"
                    anchorY="middle"
                  >
                    {`${i}`}
                  </Text>
                )}
              </group>
            );
          })}

          {/* MOVABLE SLIDING JAW ASSEMBLY (DRAGGABLE) */}
          <group
            position={[slideDistance, 0, 0]}
            {...(bind() as Record<string, unknown>)}
          >
            {/* Sliding Vernier Sleeve Body */}
            <mesh position={[0.65, 0, 0.04]} castShadow>
              <boxGeometry args={[1.4, 0.76, 0.22]} />
              <meshStandardMaterial
                color="#f8fafc"
                metalness={0.88}
                roughness={0.12}
              />
            </mesh>

            {/* Mint Green Accent Trim on Slider */}
            <mesh position={[0.65, 0.34, 0.08]}>
              <boxGeometry args={[1.4, 0.06, 0.12]} />
              <meshStandardMaterial color="#86efac" roughness={0.3} />
            </mesh>

            {/* Movable Lower Measuring Jaw */}
            <mesh position={[0, -1.0, 0]} castShadow>
              <boxGeometry args={[0.55, 1.8, 0.18]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.14}
              />
            </mesh>
            {/* Movable Upper Inside Horn */}
            <mesh position={[0, 0.75, 0]} castShadow>
              <boxGeometry args={[0.3, 0.85, 0.18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.14} />
            </mesh>

            {/* Vernier Division Marks */}
            {Array.from({ length: 11 }).map((_, i) => {
              const isMatch = i === vernierCoincidence;
              return (
                <mesh key={i} position={[0.22 + i * 0.085, 0.12, 0.15]}>
                  <boxGeometry args={[0.016, 0.18, 0.01]} />
                  <meshBasicMaterial color={isMatch ? '#38bdf8' : '#1e293b'} />
                </mesh>
              );
            })}

            {/* Top Knurled Locking Thumb Screw */}
            <mesh position={[0.65, 0.52, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.18, 0.22, 24]} />
              <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.1} />
            </mesh>

            {/* Drag Handle Indicator */}
            <group position={[0.65, -0.5, 0.12]}>
              <mesh>
                <planeGeometry args={[1.1, 0.26]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
              </mesh>
              <Text position={[0, 0, 0.01]} fontSize={0.08} color="#0f172a" anchorX="center" anchorY="middle">
                ↔ DRAG JAW
              </Text>
            </group>
          </group>

          {/* OBJECT BEING MEASURED */}
          {slideDistance > 0.05 && (
            <group position={[slideDistance / 2, -1.0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[0.42, 0.42, slideDistance, 32]} />
                <meshStandardMaterial
                  color="#e2e8f0"
                  metalness={0.96}
                  roughness={0.08}
                />
              </mesh>
              <mesh position={[-slideDistance / 2 + 0.005, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <ringGeometry args={[0.38, 0.41, 32]} />
                <meshBasicMaterial color="#f472b6" transparent opacity={0.6} />
              </mesh>
              <mesh position={[slideDistance / 2 - 0.005, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <ringGeometry args={[0.38, 0.41, 32]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
              </mesh>
            </group>
          )}
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
