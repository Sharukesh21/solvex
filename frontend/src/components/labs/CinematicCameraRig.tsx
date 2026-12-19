'use client';

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

export type CameraPreset = 'hero' | 'top' | 'side' | 'macro' | 'measurement' | 'free' | 'orbit' | 'front' | 'instrument';

interface CameraRigProps {
  preset: CameraPreset;
  target?: [number, number, number];
  presetPositions?: Partial<Record<CameraPreset, [number, number, number]>>;
}

const PRESET_CONFIGS: Record<string, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: { pos: new THREE.Vector3(5.5, 4.0, 7.0), target: new THREE.Vector3(0, 0, 0) },
  front: { pos: new THREE.Vector3(0, 1.2, 7.8), target: new THREE.Vector3(0, 0.2, 0) },
  top: { pos: new THREE.Vector3(0, 9.8, 0.1), target: new THREE.Vector3(0, 0, 0) },
  side: { pos: new THREE.Vector3(8.5, 1.5, 0), target: new THREE.Vector3(0, 0.2, 0) },
  macro: { pos: new THREE.Vector3(1.8, 1.2, 3.2), target: new THREE.Vector3(0, 0.2, 0) },
  instrument: { pos: new THREE.Vector3(1.6, 2.0, 4.5), target: new THREE.Vector3(0, 0.3, 0) },
  measurement: { pos: new THREE.Vector3(0, 0.8, 3.8), target: new THREE.Vector3(0, 0, 0) },
  orbit: { pos: new THREE.Vector3(5.5, 4.2, 7.2), target: new THREE.Vector3(0, 0, 0) },
  free: { pos: new THREE.Vector3(5.5, 4.2, 7.2), target: new THREE.Vector3(0, 0, 0) },
};

export function CinematicCameraRig({ preset, target: customTarget, presetPositions }: CameraRigProps) {
  const { camera, controls } = useThree();
  const currentTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const isTransitioning = useRef<boolean>(true);
  const prevPreset = useRef<CameraPreset>(preset);

  useEffect(() => {
    if (prevPreset.current !== preset) {
      isTransitioning.current = true;
      prevPreset.current = preset;
    }
  }, [preset]);

  const defaultConfig = PRESET_CONFIGS[preset] || PRESET_CONFIGS.hero;
  const customPos = presetPositions?.[preset];
  const desiredPos = customPos ? new THREE.Vector3(...customPos) : defaultConfig.pos;
  const desiredTarget = customTarget 
    ? new THREE.Vector3(...customTarget) 
    : defaultConfig.target;

  useFrame((_, delta) => {
    // If user is in free/orbit mode and not transitioning, let OrbitControls have full control
    if ((preset === 'orbit' || preset === 'free') && !isTransitioning.current) {
      return;
    }

    if (isTransitioning.current) {
      const factor = Math.min(1.0, delta * 4.0);
      camera.position.lerp(desiredPos, factor);
      currentTarget.current.lerp(desiredTarget, factor);
      camera.lookAt(currentTarget.current);

      // If OrbitControls is attached to Three state, keep its target in sync
      if (controls && 'target' in controls) {
        const orbitControls = controls as unknown as { target: THREE.Vector3; update?: () => void };
        orbitControls.target.copy(currentTarget.current);
        orbitControls.update?.();
      }

      // Check if settled
      if (camera.position.distanceTo(desiredPos) < 0.05 && currentTarget.current.distanceTo(desiredTarget) < 0.05) {
        isTransitioning.current = false;
      }
    } else {
      // For fixed angles like front, top, side, instrument: continuously hold position & target
      camera.position.copy(desiredPos);
      camera.lookAt(desiredTarget);
      if (controls && 'target' in controls) {
        const orbitControls = controls as unknown as { target: THREE.Vector3; update?: () => void };
        orbitControls.target.copy(desiredTarget);
        orbitControls.update?.();
      }
    }
  });

  return null;
}
