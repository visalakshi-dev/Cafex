"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group, Mesh } from "three";
import StudioCanvas from "./StudioCanvas";
import GlbOrProcedural from "./GlbOrProcedural";

interface HeroMugSceneProps {
  hasModel: boolean;
}

function SteamWisp({
  offset,
  x,
  z,
}: {
  offset: number;
  x: number;
  z: number;
}) {
  const ref = useRef<Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * 0.55 + offset) % 1;
    ref.current.position.y = 0.52 + t * 0.52;
    ref.current.position.x = x + Math.sin(t * Math.PI * 2 + offset) * 0.045;
    ref.current.position.z = z + Math.cos(t * Math.PI * 2) * 0.03;
    const s = 0.7 + Math.sin(t * Math.PI) * 0.6;
    ref.current.scale.set(s, s * 1.4, s);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.045, 16, 16]} />
      <meshStandardMaterial
        color="#FFF9F2"
        transparent
        opacity={0.22}
        roughness={1}
        depthWrite={false}
      />
    </mesh>
  );
}

function ProceduralHeroMug() {
  return (
    <group position={[0, -0.08, 0]}>
      {/* Walnut & Brass Saucer Pedestal */}
      <mesh position={[0, -0.45, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.88, 0.94, 0.09, 48]} />
        <meshStandardMaterial color="#4A3224" roughness={0.62} metalness={0.08} />
      </mesh>
      <mesh position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.86, 0.014, 16, 64]} />
        <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[0, -0.39, 0]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.58, 0.03, 40]} />
        <meshStandardMaterial color="#E6DDD1" roughness={0.5} metalness={0.04} />
      </mesh>

      {/* Stoneware Mug Body */}
      <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.36, 0.74, 48]} />
        <meshStandardMaterial color="#F7F3EE" roughness={0.42} metalness={0.04} />
      </mesh>

      {/* Subtle Terracotta Kiln Rim */}
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.018, 16, 48]} />
        <meshStandardMaterial color="#B85D43" roughness={0.45} metalness={0.06} />
      </mesh>

      {/* Inner Coffee & Microfoam */}
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.41, 0.41, 0.02, 40]} />
        <meshStandardMaterial color="#C58B57" roughness={0.35} metalness={0.08} />
      </mesh>
      {/* Latte Art Heart / Rosette Rings */}
      <mesh position={[0, 0.323, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.01, 32]} />
        <meshStandardMaterial color="#7C4B2C" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.022, 12, 32]} />
        <meshStandardMaterial color="#FBF7F0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.332, 0.04]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial color="#FBF7F0" roughness={0.6} />
      </mesh>

      {/* Sculpted Ceramic Handle */}
      <mesh position={[0.45, -0.01, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.2, 0.048, 20, 36, Math.PI]} />
        <meshStandardMaterial color="#F7F3EE" roughness={0.42} metalness={0.04} />
      </mesh>

      {/* Rising Steam Wisps */}
      <SteamWisp offset={0.0} x={-0.08} z={0.04} />
      <SteamWisp offset={0.33} x={0.06} z={-0.05} />
      <SteamWisp offset={0.66} x={0.0} z={0.06} />
    </group>
  );
}

function HeroCenterpiece({ hasModel }: { hasModel: boolean }) {
  const parallaxRef = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!parallaxRef.current) return;
    const targetRotY = state.pointer.x * 0.32;
    const targetRotX = -state.pointer.y * 0.16 + 0.08;
    parallaxRef.current.rotation.y = MathUtils.lerp(
      parallaxRef.current.rotation.y,
      targetRotY + state.clock.elapsedTime * 0.18,
      Math.min(1, delta * 3.5)
    );
    parallaxRef.current.rotation.x = MathUtils.lerp(
      parallaxRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 3.5)
    );
  });

  return (
    <Float speed={1.5} rotationIntensity={0.08} floatIntensity={0.18}>
      <group ref={parallaxRef}>
        <GlbOrProcedural
          url="/models/hero-mug.glb"
          available={hasModel}
          procedural={<ProceduralHeroMug />}
          scale={1}
        />
      </group>
    </Float>
  );
}

export default function HeroMugScene({ hasModel }: HeroMugSceneProps) {
  return (
    <StudioCanvas
      className="h-[380px] w-full sm:h-[460px] lg:h-[520px] rounded-3xl"
      cameraPosition={[0, 0.72, 2.75]}
      fov={36}
      contactShadowY={-0.68}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Kala & Crema Signature Stoneware Latte"
      ariaLabel="Interactive 3D Artisan Coffee Cup"
      eager
    >
      <HeroCenterpiece hasModel={hasModel} />
    </StudioCanvas>
  );
}
