'use client';

import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Electricity3DViewportProps {
  voltage: number;
  rKnown: number;
  rUnknown: number;
  jockeyPosCm: number;
  current: number;
  galvanoDeflectionDeg: number;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
  temperature?: number;
}

export function Electricity3DViewport({
  voltage,
  rKnown,
  rUnknown,
  jockeyPosCm,
  current,
  galvanoDeflectionDeg,
  cameraPreset,
}: Electricity3DViewportProps) {
  const needleRef = useRef<THREE.Group>(null);
  const electronsRef = useRef<THREE.InstancedMesh>(null);
  const thermFillRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Physical Needle Ballistics (2nd Order Damped Oscillator)
  const currentNeedleAngle = useRef<number>(0);
  const needleVelocity = useRef<number>(0);

  // Live prop refs
  const currentRef = useRef(current);
  const galvRef = useRef(galvanoDeflectionDeg);
  useEffect(() => {
    currentRef.current = current;
    galvRef.current = galvanoDeflectionDeg;
  }, [current, galvanoDeflectionDeg]);

  // Metre wire length in 3D scene
  const wireLength = 8.0;
  const jockeyX = -wireLength / 2 + (jockeyPosCm / 100) * wireLength;

  const electronCount = 28;

  useFrame((state, delta) => {
    // Galvanometer needle physics
    if (needleRef.current) {
      const targetAngleRad = (galvRef.current * Math.PI) / 180;
      const kSpring = 45.0;
      const cDamping = 8.5;

      const springTorque = -kSpring * (currentNeedleAngle.current - targetAngleRad);
      const dampingTorque = -cDamping * needleVelocity.current;
      const netAcceleration = springTorque + dampingTorque;

      const dt = Math.min(delta, 0.05);
      needleVelocity.current += netAcceleration * dt;
      currentNeedleAngle.current += needleVelocity.current * dt;

      needleRef.current.rotation.z = currentNeedleAngle.current;
    }

    // Animate current-flow particles along wire
    if (electronsRef.current && currentRef.current > 0) {
      const speed = Math.min(2.5, currentRef.current * 0.4);
      const time = state.clock.getElapsedTime();

      for (let i = 0; i < electronCount; i++) {
        const progress = ((i / electronCount + time * speed * 0.15) % 1 + 1) % 1;
        const x = -wireLength / 2 + progress * wireLength;
        dummy.position.set(x, 0.08, 0);
        dummy.scale.setScalar(0.06);
        dummy.updateMatrix();
        electronsRef.current.setMatrixAt(i, dummy.matrix);
      }
      electronsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#f1f2fa', 14, 34]} />

      <ambientLight intensity={1.0} />
      <directionalLight position={[6, 12, 8]} intensity={1.2} castShadow />
      <pointLight position={[jockeyX, 1, 1]} intensity={0.8} color="#5b8dee" distance={5} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping
        dampingFactor={0.05}
        minDistance={2}
        maxDistance={22}
      />

      {/* LIGHT WORKBENCH FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#e8eaf2" roughness={0.9} />
      </mesh>

      {/* METRE BRIDGE WOODEN BASE PLANK */}
      <group position={[0, -0.2, 0]}>
        <mesh receiveShadow position={[0, -0.15, 0]}>
          <boxGeometry args={[wireLength + 1.2, 0.25, 2.8]} />
          <meshStandardMaterial color="#fffdf7" roughness={0.6} metalness={0.0} />
        </mesh>

        {/* Border clamps */}
        <mesh position={[-wireLength / 2 - 0.25, 0.05, 0]}>
          <boxGeometry args={[0.4, 0.2, 2.2]} />
          <meshStandardMaterial color="#c8d0d4" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[wireLength / 2 + 0.25, 0.05, 0]}>
          <boxGeometry args={[0.4, 0.2, 2.2]} />
          <meshStandardMaterial color="#c8d0d4" metalness={0.4} roughness={0.3} />
        </mesh>

        {/* Ruler inlay */}
        <mesh position={[0, 0.01, 0.4]}>
          <boxGeometry args={[wireLength, 0.04, 0.4]} />
          <meshStandardMaterial color="#e0e4f0" roughness={0.7} />
        </mesh>

        {/* Resistance Wire */}
        <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, wireLength, 16]} />
          <meshStandardMaterial
            color="#d4a060"
            metalness={0.6}
            roughness={0.3}
            emissive="#e8b06a"
            emissiveIntensity={Math.min(0.6, current * 0.1)}
          />
        </mesh>

        {/* SLIDING JOCKEY */}
        <group position={[jockeyX, 0.2, 0]}>
          <mesh position={[0, -0.1, 0]}>
            <coneGeometry args={[0.06, 0.18, 16]} />
            <meshStandardMaterial color="#e8b06a" metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.5, 16]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.5} />
          </mesh>
        </group>

        {/* GALVANOMETER */}
        <group position={[0, 0.3, -0.9]}>
          {/* Housing */}
          <mesh>
            <cylinderGeometry args={[0.65, 0.65, 0.2, 32]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.4} />
          </mesh>
          {/* Dial face */}
          <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 32]} />
            <meshStandardMaterial color="#f8f9ff" roughness={0.8} />
          </mesh>
          {/* Zero-center tick */}
          <mesh position={[0, 0.12, 0.2]}>
            <boxGeometry args={[0.02, 0.01, 0.15]} />
            <meshBasicMaterial color="#5b8dee" />
          </mesh>
          {/* Deflection Needle */}
          <group ref={needleRef} position={[0, 0.13, 0]}>
            <mesh position={[0, 0, 0.25]}>
              <boxGeometry args={[0.02, 0.01, 0.45]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
          </group>
        </group>

        {/* DC POWER SUPPLY */}
        <group position={[-wireLength / 2 - 1.2, 0.3, 0]}>
          <mesh>
            <boxGeometry args={[0.9, 0.7, 1.2]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.5} />
          </mesh>
          {/* Voltage LED */}
          <mesh position={[0.46, 0.1, 0]}>
            <boxGeometry args={[0.02, 0.2, 0.6]} />
            <meshBasicMaterial color="#5b8dee" />
          </mesh>
        </group>

        {/* THERMOMETER (calorimeter temperature indicator) */}
        <group position={[wireLength / 2 + 1.2, 0.5, 0]}>
          {/* Glass tube */}
          <mesh>
            <cylinderGeometry args={[0.09, 0.09, 1.4, 16]} />
            <meshStandardMaterial color="#e8f0ff" transparent opacity={0.5} roughness={0.1} />
          </mesh>
          {/* Mercury fill — height driven by temperature (simulated from current) */}
          <mesh ref={thermFillRef} position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.055, 0.055, Math.max(0.05, Math.min(1.1, current * 0.08)), 12]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {/* Bulb */}
          <mesh position={[0, -0.75, 0]}>
            <sphereGeometry args={[0.11, 16, 16]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>

      {/* CURRENT FLOW PARTICLES */}
      <instancedMesh ref={electronsRef} args={[undefined, undefined, electronCount]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#5b8dee" />
      </instancedMesh>
    </>
  );
}
