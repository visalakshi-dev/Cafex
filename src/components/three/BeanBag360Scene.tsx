"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group } from "three";
import StudioCanvas from "./StudioCanvas";
import GlbOrProcedural from "./GlbOrProcedural";

interface BeanBag360SceneProps {
  hasModel: boolean;
  selectedGrind: string;
}

function ProceduralBeanBag({ selectedGrind }: { selectedGrind: string }) {
  const bagRef = useRef<Group>(null);
  const pulseTarget = useRef(0);
  const prevGrind = useRef(selectedGrind);

  useFrame((_, delta) => {
    if (prevGrind.current !== selectedGrind) {
      prevGrind.current = selectedGrind;
      pulseTarget.current = 1;
    }
    pulseTarget.current = MathUtils.lerp(
      pulseTarget.current,
      0,
      Math.min(1, delta * 5)
    );
    if (bagRef.current) {
      const s = 1 + pulseTarget.current * 0.045;
      bagRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={bagRef} position={[0, -0.08, 0]}>
      {/* Travertine Shelf Plinth */}
      <mesh position={[0, -0.58, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 0.96, 0.14, 48]} />
        <meshStandardMaterial color="#EFE8DF" roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[0, -0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.012, 14, 64]} />
        <meshStandardMaterial color="#C58B57" roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Kraft Paper Gusseted Bag Body */}
      <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.94, 0.34]} />
        <meshStandardMaterial color="#D6C1A6" roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Top Folded Crimp Seal */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[0.7, 0.1, 0.14]} />
        <meshStandardMaterial color="#C8B092" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.7, 0.03, 0.15]} />
        <meshStandardMaterial color="#C58B57" roughness={0.32} metalness={0.8} />
      </mesh>

      {/* Front Espresso Charcoal Roast Band */}
      <mesh position={[0, -0.04, 0.173]}>
        <boxGeometry args={[0.54, 0.56, 0.012]} />
        <meshStandardMaterial color="#1C1714" roughness={0.62} metalness={0.08} />
      </mesh>
      {/* Front Brass Crest Medallion */}
      <mesh position={[0, 0.08, 0.181]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.01, 32]} />
        <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.88} />
      </mesh>
      {/* Back Degassing Valve */}
      <mesh position={[0, 0.18, -0.175]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.018, 24]} />
        <meshStandardMaterial color="#5C524B" roughness={0.45} metalness={0.35} />
      </mesh>

      {/* Side Fold Gussets */}
      <mesh position={[-0.342, -0.02, 0]}>
        <boxGeometry args={[0.012, 0.9, 0.24]} />
        <meshStandardMaterial color="#B85D43" roughness={0.7} />
      </mesh>
      <mesh position={[0.342, -0.02, 0]}>
        <boxGeometry args={[0.012, 0.9, 0.24]} />
        <meshStandardMaterial color="#B85D43" roughness={0.7} />
      </mesh>

      {/* Roasted Coffee Beans Cluster on Plinth */}
      <group position={[0.48, -0.47, 0.26]}>
        <mesh position={[0, 0, 0]} rotation={[0.2, 0.5, 0.3]} castShadow>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial color="#3E2417" roughness={0.55} />
        </mesh>
        <mesh position={[0.1, 0, 0.06]} rotation={[0.5, 1.1, 0.1]} castShadow>
          <sphereGeometry args={[0.05, 16, 12]} />
          <meshStandardMaterial color="#4D2E1E" roughness={0.55} />
        </mesh>
        <mesh position={[-0.08, 0, 0.1]} rotation={[0.1, 0.8, 0.4]} castShadow>
          <sphereGeometry args={[0.048, 16, 12]} />
          <meshStandardMaterial color="#351E12" roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

export default function BeanBag360Scene({
  hasModel,
  selectedGrind,
}: BeanBag360SceneProps) {
  return (
    <StudioCanvas
      className="h-[380px] w-full sm:h-[450px] rounded-3xl border border-warm-border bg-surface-alt/50"
      cameraPosition={[0, 0.35, 2.55]}
      fov={36}
      contactShadowY={-0.68}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Chikmagalur Monsoon Reserve 250g Coffee Bag"
      ariaLabel="360-degree Interactive Coffee Bean Bag"
    >
      <GlbOrProcedural
        url="/models/bean-bag.glb"
        available={hasModel}
        procedural={<ProceduralBeanBag selectedGrind={selectedGrind} />}
      />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.9}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 1.9}
      />
    </StudioCanvas>
  );
}
