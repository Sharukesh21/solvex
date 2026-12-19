'use client';

import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CinematicCameraRig } from './CinematicCameraRig';

interface Waves3DViewportProps {
  amplitude1: number;
  amplitude2: number;
  frequency1: number;
  frequency2: number;
  wavelength: number;
  sourceSpacing: number;
  phaseDiff: number;
  waveSpeed: number;
  damping: number;
  showVectors: boolean;
  cameraPreset: 'orbit' | 'front' | 'top' | 'instrument';
}

// Light-themed GLSL wave shader
const WaveShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uA1: { value: 0.8 },
    uA2: { value: 0.8 },
    uOmega1: { value: 3.0 },
    uOmega2: { value: 3.0 },
    uK: { value: 3.14 },
    uDamping: { value: 0.04 },
    uSourceHalf: { value: 1.5 },
    uPhaseDiff: { value: 0.0 },
  },
  vertexShader: `
    uniform float uTime;
    uniform float uA1;
    uniform float uA2;
    uniform float uOmega1;
    uniform float uOmega2;
    uniform float uK;
    uniform float uDamping;
    uniform float uSourceHalf;
    uniform float uPhaseDiff;

    varying vec2 vUv;
    varying float vElevation;

    void main() {
      vUv = uv;
      vec3 pos = position;

      float r1 = length(vec2(pos.x + uSourceHalf, pos.y));
      float r2 = length(vec2(pos.x - uSourceHalf, pos.y));

      float atten1 = exp(-uDamping * r1) / max(1.0, sqrt(r1));
      float atten2 = exp(-uDamping * r2) / max(1.0, sqrt(r2));

      float z1 = uA1 * atten1 * sin(uK * r1 - uOmega1 * uTime);
      float z2 = uA2 * atten2 * sin(uK * r2 - uOmega2 * uTime + uPhaseDiff);

      float elevation = z1 + z2;
      pos.z = elevation;
      vElevation = elevation;

      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv;
    varying float vElevation;

    void main() {
      // Light-themed wave colors: soft blue-purple palette on white/cream base
      vec3 troughColor = vec3(0.88, 0.90, 0.98); // near-white lavender
      vec3 midColor    = vec3(0.60, 0.72, 0.95); // mid blue
      vec3 peakColor   = vec3(0.36, 0.55, 0.93); // accent blue (#5b8dee-ish)

      float factor = clamp((vElevation + 1.0) * 0.5, 0.0, 1.0);
      vec3 color = mix(troughColor, midColor, factor);
      color = mix(color, peakColor, pow(factor, 2.5));

      gl_FragColor = vec4(color, 0.90);
    }
  `,
};

export function Waves3DViewport({
  amplitude1,
  amplitude2,
  frequency1,
  frequency2,
  wavelength,
  sourceSpacing,
  phaseDiff,
  waveSpeed,
  damping,
  showVectors,
  cameraPreset,
}: Waves3DViewportProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const size = 16;
  const segments = 80;

  const geom = useMemo(
    () => new THREE.PlaneGeometry(size, size, segments, segments),
    [size, segments]
  );

  const k = (2 * Math.PI) / Math.max(0.1, wavelength);
  const omega1 = 2 * Math.PI * frequency1;
  const omega2 = 2 * Math.PI * frequency2;
  const sHalf = sourceSpacing / 2;

  // Live prop refs for useFrame
  const a1Ref = useRef(amplitude1);
  const a2Ref = useRef(amplitude2);
  const o1Ref = useRef(omega1);
  const o2Ref = useRef(omega2);
  const kRef = useRef(k);
  const dampRef = useRef(damping);
  const sHalfRef = useRef(sHalf);
  const phaseRef = useRef(phaseDiff);

  useEffect(() => {
    a1Ref.current = amplitude1;
    a2Ref.current = amplitude2;
    o1Ref.current = omega1;
    o2Ref.current = omega2;
    kRef.current = k;
    dampRef.current = damping;
    sHalfRef.current = sHalf;
    phaseRef.current = phaseDiff;
  }, [amplitude1, amplitude2, omega1, omega2, k, damping, sHalf, phaseDiff]);

  useFrame((state) => {
    if (materialRef.current) {
      const u = materialRef.current.uniforms;
      u.uTime.value = state.clock.getElapsedTime();
      u.uA1.value = a1Ref.current;
      u.uA2.value = a2Ref.current;
      u.uOmega1.value = o1Ref.current;
      u.uOmega2.value = o2Ref.current;
      u.uK.value = kRef.current;
      u.uDamping.value = dampRef.current;
      u.uSourceHalf.value = sHalfRef.current;
      u.uPhaseDiff.value = phaseRef.current;
    }
  });

  return (
    <>
      <color attach="background" args={['#f1f2fa']} />
      <fog attach="fog" args={['#f1f2fa', 14, 38]} />

      <ambientLight intensity={1.1} />
      <directionalLight position={[8, 12, 8]} intensity={1.2} />

      <pointLight position={[-sHalf, 0, 0.8]} intensity={0.8} color="#5b8dee" distance={8} />
      <pointLight position={[sHalf, 0, 0.8]} intensity={0.8} color="#a78bfa" distance={8} />

      <CinematicCameraRig preset={cameraPreset} />
      <OrbitControls
        makeDefault
        enabled={cameraPreset === 'orbit' || (cameraPreset as string) === 'free'}
        enableDamping
        dampingFactor={0.05}
        minDistance={3}
        maxDistance={28}
        maxPolarAngle={Math.PI / 2 + 0.05}
      />

      {/* GPU SHADER WAVE SURFACE */}
      <group rotation={[-Math.PI / 2.3, 0, 0]} position={[0, -0.5, 0]}>
        <mesh geometry={geom}>
          <shaderMaterial
            ref={materialRef}
            args={[WaveShaderMaterial]}
            transparent
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Source 1 Agitator */}
        <mesh position={[-sHalf, 0, 0.1]}>
          <sphereGeometry args={[0.2, 32, 32]} />
          <meshStandardMaterial color="#5b8dee" roughness={0.3} />
        </mesh>

        {/* Source 2 Agitator */}
        <mesh position={[sHalf, 0, 0.1]}>
          <sphereGeometry args={[0.2, 32, 32]} />
          <meshStandardMaterial color="#a78bfa" roughness={0.3} />
        </mesh>
      </group>

      {/* Tank Border Rim — light clay */}
      <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2.3, 0, 0]}>
        <ringGeometry args={[11.5, 11.8, 4]} />
        <meshStandardMaterial color="#c8d0d4" roughness={0.5} />
      </mesh>
    </>
  );
}
