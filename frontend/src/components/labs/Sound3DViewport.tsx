'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';
import { StudioLaboratoryStage } from './StudioLaboratoryStage';

interface Sound3DViewportProps {
  frequency: number; // Hz
  amplitude: number; // 0 to 1
  harmonics: number; // 1 to 5
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

export function Sound3DViewport({
  frequency,
  amplitude,
  harmonics,
  cameraPreset,
}: Sound3DViewportProps) {
  const lineRef = useRef<THREE.Line>(null);
  const forkLeftRef = useRef<THREE.Mesh>(null);
  const forkRightRef = useRef<THREE.Mesh>(null);
  const length = 8.0;
  const count = 120;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const omega = 2 * Math.PI * (frequency / 250); // visual animation speed scaled to frequency

    // Fast acoustic prong vibration
    const prongVibration = Math.sin(omega * t * 4) * (amplitude * 0.08);
    if (forkLeftRef.current) forkLeftRef.current.position.x = -0.35 - prongVibration;
    if (forkRightRef.current) forkRightRef.current.position.x = 0.35 + prongVibration;

    // Real-time dynamic standing acoustic wave on wire
    if (lineRef.current) {
      const posAttr = lineRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= count; i++) {
        const x = -length / 2 + (i / count) * length;
        let y = 0;
        for (let h = 1; h <= harmonics; h++) {
          const k = (h * Math.PI) / length;
          y += (amplitude / h) * Math.sin(k * (x + length / 2)) * Math.cos(omega * t * h);
        }
        posAttr.setXYZ(i, x, y * 1.4, 0);
      }
      posAttr.needsUpdate = true;
    }
  });

  const initialPoints = React.useMemo(() => {
    const pts = [];
    for (let i = 0; i <= count; i++) {
      pts.push(new THREE.Vector3(-length / 2 + (i / count) * length, 0, 0));
    }
    return pts;
  }, [length, count]);

  const lineGeometry = React.useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setFromPoints(initialPoints);
    return geom;
  }, [initialPoints]);

  return (
    <>
      <StudioLaboratoryStage
        accentColor="#00f5d4"
        secondaryColor="#a855f7"
        stageRadius={4.4}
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

        {/* ── SOUND WAVE RESONANCE BENCH & TUNING FORK ALONE ── */}
        <group position={[0, -0.2, 0]}>
          {/* Main Clean Optical Sound Bench */}
          <mesh position={[0, -0.6, 0]} receiveShadow>
            <boxGeometry args={[9.5, 0.22, 2.2]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} metalness={0.15} />
          </mesh>

          {/* Left Post with Resonant Clamping Hub */}
          <mesh position={[-length / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 1.4, 24]} />
            <meshStandardMaterial color="#c084fc" roughness={0.3} />
          </mesh>

          {/* Right Post with Tension Pulley */}
          <mesh position={[length / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 1.4, 24]} />
            <meshStandardMaterial color="#c084fc" roughness={0.3} />
          </mesh>

          {/* VIBRATING ACOUSTIC RESONANCE STRING (ANIMATED LIVE AT 60 FPS) */}
          <primitive
            object={
              new THREE.Line(
                lineGeometry,
                new THREE.LineBasicMaterial({ color: 0x5b8dee, linewidth: 3 })
              )
            }
            ref={lineRef}
          />

          {/* PRECISION TUNING FORK SOUND GENERATOR (MOUNTED ON RESONANCE SOUND BOX) */}
          <group position={[0, 1.2, -1.0]}>
            {/* Wooden / Clay Sound Box */}
            <mesh position={[0, -0.4, 0]}>
              <boxGeometry args={[1.6, 0.5, 1.1]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.5} />
            </mesh>
            {/* Tuning Fork Stem */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.5, 16]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
            </mesh>
            {/* Tuning Fork Crossbar */}
            <mesh position={[0, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 0.7, 16]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
            </mesh>
            {/* Left Vibrating Prong */}
            <mesh position={[-0.35, 0.85, 0]} ref={forkLeftRef}>
              <cylinderGeometry args={[0.05, 0.05, 1.2, 16]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
            </mesh>
            {/* Right Vibrating Prong */}
            <mesh position={[0.35, 0.85, 0]} ref={forkRightRef}>
              <cylinderGeometry args={[0.05, 0.05, 1.2, 16]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
            </mesh>
          </group>
        </group>
      </StudioLaboratoryStage>
    </>
  );
}
