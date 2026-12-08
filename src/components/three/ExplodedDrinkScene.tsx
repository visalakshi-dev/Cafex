"use client";

import React, { useCallback, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import type { Group, Object3D } from "three";
import StudioCanvas from "./StudioCanvas";
import GlbOrProcedural from "./GlbOrProcedural";

interface ExplodedDrinkSceneProps {
  hasModel: boolean;
  progressRef: React.MutableRefObject<number>;
}

function ProceduralExplodedLayers({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
}) {
  const rootRef = useRef<Group>(null);
  const glassRef = useRef<Group>(null);
  const jaggeryRef = useRef<Group>(null);
  const milkRef = useRef<Group>(null);
  const iceRef = useRef<Group>(null);
  const espressoRef = useRef<Group>(null);
  const foamRef = useRef<Group>(null);

  useFrame((_, delta) => {
    const p = MathUtils.clamp(progressRef.current, 0, 1);
    const smooth = Math.min(1, delta * 8);

    if (rootRef.current) {
      rootRef.current.rotation.y = MathUtils.lerp(
        rootRef.current.rotation.y,
        p * Math.PI * 1.15 - 0.25,
        smooth
      );
    }
    if (glassRef.current) {
      glassRef.current.position.y = MathUtils.lerp(
        glassRef.current.position.y,
        -0.42 * p,
        smooth
      );
    }
    if (jaggeryRef.current) {
      jaggeryRef.current.position.y = MathUtils.lerp(
        jaggeryRef.current.position.y,
        -0.12 * p,
        smooth
      );
    }
    if (milkRef.current) {
      milkRef.current.position.y = MathUtils.lerp(
        milkRef.current.position.y,
        0.16 * p,
        smooth
      );
    }
    if (iceRef.current) {
      iceRef.current.position.y = MathUtils.lerp(
        iceRef.current.position.y,
        0.44 * p,
        smooth
      );
      iceRef.current.rotation.y = p * 0.45;
    }
    if (espressoRef.current) {
      espressoRef.current.position.y = MathUtils.lerp(
        espressoRef.current.position.y,
        0.72 * p,
        smooth
      );
    }
    if (foamRef.current) {
      foamRef.current.position.y = MathUtils.lerp(
        foamRef.current.position.y,
        1.02 * p,
        smooth
      );
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.22, 0]} scale={0.92}>
      {/* Layer 1: Double-Wall Hand-Blown Glass + Brass Coaster */}
      <group ref={glassRef}>
        <mesh position={[0, -0.48, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.56, 0.6, 0.05, 40]} />
          <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
        </mesh>
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.34, 0.86, 40, 1, true]} />
          <meshPhysicalMaterial
            color="#F5EFE8"
            transparent
            opacity={0.34}
            roughness={0.08}
            metalness={0.05}
            reflectivity={0.9}
          />
        </mesh>
        <mesh position={[0, -0.43, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.04, 36]} />
          <meshPhysicalMaterial
            color="#EFE8DF"
            transparent
            opacity={0.55}
            roughness={0.12}
          />
        </mesh>
      </group>

      {/* Layer 2: Palm Jaggery Reduction */}
      <group ref={jaggeryRef}>
        <mesh position={[0, -0.32, 0]} castShadow>
          <cylinderGeometry args={[0.33, 0.31, 0.16, 36]} />
          <meshStandardMaterial color="#8A4F28" roughness={0.25} metalness={0.08} />
        </mesh>
      </group>

      {/* Layer 3: Velvety A2 / Oat Milk Body */}
      <group ref={milkRef}>
        <mesh position={[0, -0.06, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.33, 0.34, 36]} />
          <meshStandardMaterial color="#F2E7D8" roughness={0.45} />
        </mesh>
      </group>

      {/* Layer 4: Crystal Clear Ice Cubes */}
      <group ref={iceRef}>
        <mesh position={[-0.12, 0.14, 0.08]} rotation={[0.25, 0.4, 0.15]} castShadow>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent
            opacity={0.62}
            roughness={0.06}
          />
        </mesh>
        <mesh position={[0.13, 0.16, -0.06]} rotation={[-0.2, 0.7, 0.3]} castShadow>
          <boxGeometry args={[0.15, 0.15, 0.15]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent
            opacity={0.62}
            roughness={0.06}
          />
        </mesh>
        <mesh position={[0.0, 0.18, 0.12]} rotation={[0.4, 0.15, -0.2]} castShadow>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent
            opacity={0.62}
            roughness={0.06}
          />
        </mesh>
      </group>

      {/* Layer 5: Double Ristretto Chikmagalur Espresso */}
      <group ref={espressoRef}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.36, 0.14, 36]} />
          <meshStandardMaterial color="#3A2218" roughness={0.32} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.02, 36]} />
          <meshStandardMaterial color="#C58B57" roughness={0.38} />
        </mesh>
      </group>

      {/* Layer 6: Smoked Cinnamon & Microfoam Crown */}
      <group ref={foamRef}>
        <mesh position={[0, 0.37, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.37, 0.09, 36]} />
          <meshStandardMaterial color="#FBF7F1" roughness={0.7} />
        </mesh>
        {/* Ceylon Cinnamon Quill */}
        <mesh position={[0.1, 0.44, 0.04]} rotation={[0.3, 0.4, 1.15]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, 0.34, 16]} />
          <meshStandardMaterial color="#8B4829" roughness={0.68} />
        </mesh>
        {/* Star Anise / Brass Spice Accent */}
        <mesh position={[-0.08, 0.43, -0.05]} rotation={[0.2, 0.5, 0]}>
          <octahedronGeometry args={[0.045, 0]} />
          <meshStandardMaterial color="#B85D43" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function GlbExplodedWrapper({
  hasModel,
  progressRef,
}: {
  hasModel: boolean;
  progressRef: React.MutableRefObject<number>;
}) {
  const glbRootRef = useRef<Object3D | null>(null);
  const groupRef = useRef<Group>(null);

  const handleSceneReady = useCallback((root: Object3D) => {
    glbRootRef.current = root;
  }, []);

  useFrame((_, delta) => {
    if (!hasModel || !glbRootRef.current) return;
    const p = MathUtils.clamp(progressRef.current, 0, 1);
    const smooth = Math.min(1, delta * 8);

    if (groupRef.current) {
      groupRef.current.rotation.y = MathUtils.lerp(
        groupRef.current.rotation.y,
        p * Math.PI * 1.15,
        smooth
      );
    }

    const offsets: Record<string, number> = {
      cup_glass: -0.35 * p,
      milk_layer: 0.1 * p,
      ice_cubes: 0.35 * p,
      espresso_swirl: 0.6 * p,
      foam_top: 0.9 * p,
    };

    Object.entries(offsets).forEach(([nodeName, targetY]) => {
      const node = glbRootRef.current?.getObjectByName(nodeName);
      if (node) {
        node.position.y = MathUtils.lerp(node.position.y, targetY, smooth);
      }
    });
  });

  return (
    <group ref={groupRef}>
      <GlbOrProcedural
        url="/models/signature-drink.glb"
        available={hasModel}
        procedural={<ProceduralExplodedLayers progressRef={progressRef} />}
        onSceneReady={handleSceneReady}
      />
    </group>
  );
}

export default function ExplodedDrinkScene({
  hasModel,
  progressRef,
}: ExplodedDrinkSceneProps) {
  return (
    <StudioCanvas
      className="h-[420px] w-full sm:h-[500px] lg:h-[540px] rounded-3xl"
      cameraPosition={[0, 0.55, 3.1]}
      fov={36}
      contactShadowY={-0.9}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Exploded Signature Monsoon Jaggery Latte"
      ariaLabel="Scroll-animated Exploded Signature Drink"
    >
      <GlbExplodedWrapper hasModel={hasModel} progressRef={progressRef} />
    </StudioCanvas>
  );
}
