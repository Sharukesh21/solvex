'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface HeatTransfer3DViewportProps {
  heaterTemp: number; // °C
  rodMaterial: 'copper' | 'aluminum' | 'iron' | 'glass';
  thermalConductivity: number; // W/(m·K)
  simTime: number;
  isPlaying?: boolean;
  timeScale?: number;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function HeatTransfer3DViewport({
  heaterTemp,
  rodMaterial,
  thermalConductivity,
  simTime,
  isPlaying = true,
  timeScale = 1.0,
  cameraPreset,
}: HeatTransfer3DViewportProps) {
  const rodLength = 6.4;
  const segments = 24;
  const segmentMeshesRef = useRef<(THREE.Mesh | null)[]>([]);

  // 1D Transient Diffusion Array (initialized at ambient 20°C)
  const tempGridRef = useRef<number[]>(new Array(segments).fill(20));

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(0.04, delta) * timeScale;
    const grid = tempGridRef.current;
    
    // Boundary condition at x = 0 (Heater burner contact)
    grid[0] = heaterTemp;

    // Material thermal diffusivity: alpha = k / (rho * c)
    const alpha = 0.08 + (thermalConductivity / 400) * 0.55;

    // 1D Finite Difference Heat Diffusion in real-time
    const nextGrid = [...grid];
    for (let i = 1; i < segments - 1; i++) {
      const d2T = grid[i + 1] - 2 * grid[i] + grid[i - 1];
      const cooling = 0.03 * (grid[i] - 20); // convective air loss
      nextGrid[i] += (alpha * d2T - cooling) * dt * 5.0;
    }
    // Tip cold contact boundary at x = L (contact with ice cube)
    nextGrid[segments - 1] = 0;
    tempGridRef.current = nextGrid;

    // Update 3D Segment Materials with real-time temperature gradient
    for (let i = 0; i < segments; i++) {
      const mesh = segmentMeshesRef.current[i];
      if (mesh) {
        const tVal = nextGrid[i];
        const fraction = Math.max(0, Math.min(1, (tVal - 0) / (heaterTemp || 1)));
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat) {
          // Hot glowing orange/red on left, cyan on right
          mat.color.setRGB(0.1 + fraction * 0.9, 0.2 + fraction * 0.4, 0.9 - fraction * 0.7);
          mat.emissive.setRGB(fraction * 0.95, fraction * 0.35, (1 - fraction) * 0.3);
          mat.emissiveIntensity = 0.3 + fraction * 0.8;
        }
      }
    }
  });

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#f97316"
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

        {/* ── HEAT TRANSFER EXPERIMENT EQUIPMENT ALONE ── */}
        <group position={[0, -0.4, 0]}>
          {/* Main Clean Platform Support Tray */}
          <mesh position={[0, -0.6, 0]} receiveShadow>
            <boxGeometry args={[8.4, 0.25, 2.4]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.15} />
          </mesh>

          {/* Left Stand Clamp Arm */}
          <group position={[-rodLength / 2 - 0.2, 0.2, 0]}>
            <mesh position={[0, -0.4, 0]}>
              <cylinderGeometry args={[0.25, 0.3, 0.9, 32]} />
              <meshStandardMaterial color="#a855f7" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.25, 32]} />
              <meshStandardMaterial color="#c084fc" roughness={0.25} />
            </mesh>
          </group>

          {/* Right Stand Clamp Arm */}
          <group position={[rodLength / 2 + 0.2, 0.2, 0]}>
            <mesh position={[0, -0.4, 0]}>
              <cylinderGeometry args={[0.25, 0.3, 0.9, 32]} />
              <meshStandardMaterial color="#a855f7" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.25, 32]} />
              <meshStandardMaterial color="#c084fc" roughness={0.25} />
            </mesh>
          </group>

          {/* BUNSEN BURNER WITH FLAME (LEFT) */}
          <group position={[-rodLength / 2 + 0.6, -0.15, 0]}>
            <mesh position={[0, -0.2, 0]}>
              <cylinderGeometry args={[0.35, 0.45, 0.3, 24]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.35, 24]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
            </mesh>
            {/* Luminous Flame */}
            <mesh position={[0, 0.4, 0]}>
              <coneGeometry args={[0.18, 0.5, 16]} />
              <meshBasicMaterial color="#f97316" />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.12, 16, 16]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>

          {/* ICE BLOCK (RIGHT) */}
          <group position={[rodLength / 2 - 0.6, -0.15, 0]}>
            <mesh position={[0, -0.2, 0]}>
              <cylinderGeometry args={[0.45, 0.5, 0.2, 32]} />
              <meshStandardMaterial color="#a855f7" roughness={0.3} />
            </mesh>
            {/* Translucent Ice Block */}
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.6, 0.6, 0.6]} />
              <meshStandardMaterial
                color="#e0f2fe"
                transparent
                opacity={0.85}
                roughness={0.1}
              />
            </mesh>
          </group>

          {/* METALLIC CONDUCTIVE ROD SEGMENTS SHOWING LIVE DIFFUSION */}
          <group position={[-rodLength / 2, 0.3, 0]}>
            {Array.from({ length: segments }).map((_, i) => {
              const x = (i / segments) * rodLength;
              return (
                <mesh
                  key={i}
                  ref={(el) => {
                    segmentMeshesRef.current[i] = el;
                  }}
                  position={[x + (rodLength / segments) / 2, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.16, 0.16, rodLength / segments, 24]} />
                  <meshStandardMaterial
                    color="#38bdf8"
                    metalness={0.6}
                    roughness={0.2}
                  />
                </mesh>
              );
            })}
          </group>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
