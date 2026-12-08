"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group } from "three";
import StudioCanvas from "./StudioCanvas";

interface LoyaltyCard3DSceneProps {
  stamps: number;
  maxStamps?: number;
}

function LoyaltyMemberCard({
  stamps,
  maxStamps = 10,
}: {
  stamps: number;
  maxStamps: number;
}) {
  const cardRef = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!cardRef.current) return;
    const targetRotY = state.pointer.x * 0.35 + Math.sin(state.clock.elapsedTime * 0.6) * 0.08;
    const targetRotX = -state.pointer.y * 0.22 + 0.08;
    cardRef.current.rotation.y = MathUtils.lerp(
      cardRef.current.rotation.y,
      targetRotY,
      Math.min(1, delta * 4)
    );
    cardRef.current.rotation.x = MathUtils.lerp(
      cardRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 4)
    );
  });

  const stampIndices = Array.from({ length: maxStamps }, (_, idx) => idx);

  return (
    <Float speed={1.6} rotationIntensity={0.05} floatIntensity={0.14}>
      <group ref={cardRef} position={[0, 0.05, 0]}>
        {/* Matte Espresso Charcoal Card Base */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.1, 1.3, 0.055]} />
          <meshStandardMaterial color="#1C1714" roughness={0.42} metalness={0.28} />
        </mesh>

        {/* Burnished Brass Border Trim */}
        <mesh position={[0, 0, 0.029]}>
          <boxGeometry args={[1.98, 1.18, 0.008]} />
          <meshStandardMaterial color="#C58B57" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.031]}>
          <boxGeometry args={[1.94, 1.14, 0.008]} />
          <meshStandardMaterial color="#1C1714" roughness={0.45} metalness={0.2} />
        </mesh>

        {/* Embossed Brass Roastery Crest */}
        <mesh position={[-0.62, 0.24, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.014, 32]} />
          <meshStandardMaterial color="#C58B57" roughness={0.24} metalness={0.9} />
        </mesh>
        {/* Top Accent Stripe */}
        <mesh position={[0.28, 0.26, 0.038]}>
          <boxGeometry args={[1.05, 0.04, 0.01]} />
          <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
        </mesh>
        <mesh position={[0.12, 0.16, 0.038]}>
          <boxGeometry args={[0.72, 0.024, 0.01]} />
          <meshStandardMaterial color="#8E7B6B" roughness={0.5} />
        </mesh>

        {/* 10 Tactile Stamp Perforations (2 rows x 5 cols) */}
        {stampIndices.map((idx) => {
          const row = Math.floor(idx / 5);
          const col = idx % 5;
          const x = -0.64 + col * 0.32;
          const y = -0.14 - row * 0.26;
          const earned = idx < stamps;
          return (
            <mesh
              key={idx}
              position={[x, y, 0.04]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.085, 0.085, 0.016, 24]} />
              <meshStandardMaterial
                color={earned ? "#C58B57" : "#332B26"}
                roughness={earned ? 0.22 : 0.7}
                metalness={earned ? 0.88 : 0.1}
              />
            </mesh>
          );
        })}
      </group>
    </Float>
  );
}

export default function LoyaltyCard3DScene({
  stamps,
  maxStamps = 10,
}: LoyaltyCard3DSceneProps) {
  return (
    <StudioCanvas
      className="h-[320px] w-full sm:h-[360px] rounded-3xl border border-warm-border bg-surface-alt/40"
      cameraPosition={[0, 0.2, 2.7]}
      fov={35}
      contactShadowY={-0.82}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Kala & Crema Reserve Loyalty Card"
      ariaLabel="Interactive 3D Loyalty Member Card"
    >
      <LoyaltyMemberCard stamps={stamps} maxStamps={maxStamps} />
    </StudioCanvas>
  );
}
