"use client";

import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group } from "three";
import StudioCanvas from "./StudioCanvas";
import GlbOrProcedural from "./GlbOrProcedural";
import type {
  DrinkSize,
  DrinkTemperature,
  PedestalProductKey,
} from "@/store/useCafeStore";

export interface TastingPedestalSceneProps {
  hasPastryModel: boolean;
  productKey: PedestalProductKey;
  temperature: DrinkTemperature;
  size: DrinkSize;
  milkLabel: string;
  hasExtraShot: boolean;
  hasCardamom: boolean;
  inStock: boolean;
}

function getMilkColor(milkLabel: string): string {
  if (milkLabel.toLowerCase().includes("oat")) return "#EDE0CE";
  if (milkLabel.toLowerCase().includes("almond")) return "#F3EADB";
  return "#FAF4EA";
}

function HotCeramicMug({
  milkLabel,
  hasExtraShot,
  hasCardamom,
}: {
  milkLabel: string;
  hasExtraShot: boolean;
  hasCardamom: boolean;
}) {
  const cremaColor = hasExtraShot ? "#7B4423" : "#C58B57";
  const foamColor = getMilkColor(milkLabel);

  return (
    <group position={[0, 0.05, 0]}>
      {/* Ceramic Mug */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.34, 0.66, 44]} />
        <meshStandardMaterial color="#F7F3EE" roughness={0.4} metalness={0.05} />
      </mesh>
      {/* Brass Rim */}
      <mesh position={[0, 0.325, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.41, 0.015, 16, 44]} />
        <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
      </mesh>
      {/* Crema + Microfoam */}
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.02, 36]} />
        <meshStandardMaterial color={cremaColor} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.305, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.012, 32]} />
        <meshStandardMaterial color={foamColor} roughness={0.6} />
      </mesh>
      {hasCardamom && (
        <group position={[0, 0.315, 0]}>
          <mesh position={[0.04, 0, 0.03]}>
            <sphereGeometry args={[0.018, 10, 10]} />
            <meshStandardMaterial color="#4B6B53" roughness={0.7} />
          </mesh>
          <mesh position={[-0.05, 0, -0.02]}>
            <sphereGeometry args={[0.015, 10, 10]} />
            <meshStandardMaterial color="#4B6B53" roughness={0.7} />
          </mesh>
          <mesh position={[0.01, 0, -0.06]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshStandardMaterial color="#8B4829" roughness={0.7} />
          </mesh>
        </group>
      )}
      {/* Handle */}
      <mesh position={[0.42, 0.01, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.18, 0.042, 16, 32, Math.PI]} />
        <meshStandardMaterial color="#F7F3EE" roughness={0.4} metalness={0.05} />
      </mesh>
    </group>
  );
}

function IcedTumbler({
  milkLabel,
  hasExtraShot,
}: {
  milkLabel: string;
  hasExtraShot: boolean;
}) {
  const milkColor = getMilkColor(milkLabel);
  const espressoColor = hasExtraShot ? "#2D180F" : "#4E2E1E";

  return (
    <group position={[0, 0.14, 0]}>
      {/* Outer Glass Tumbler */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.37, 0.29, 0.92, 40, 1, true]} />
        <meshPhysicalMaterial
          color="#F7F3EE"
          transparent
          opacity={0.34}
          roughness={0.08}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, -0.44, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.04, 36]} />
        <meshPhysicalMaterial color="#EFE8DF" transparent opacity={0.55} roughness={0.1} />
      </mesh>

      {/* Milk Base Layer */}
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.31, 0.27, 0.44, 36]} />
        <meshStandardMaterial color={milkColor} roughness={0.45} />
      </mesh>

      {/* Espresso Gradient Top */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.33, 0.31, 0.24, 36]} />
        <meshStandardMaterial color={espressoColor} roughness={0.3} />
      </mesh>

      {/* Ice Cubes */}
      <mesh position={[-0.1, 0.26, 0.07]} rotation={[0.3, 0.5, 0.2]}>
        <boxGeometry args={[0.15, 0.15, 0.15]} />
        <meshPhysicalMaterial color="#FFFFFF" transparent opacity={0.62} roughness={0.05} />
      </mesh>
      <mesh position={[0.11, 0.28, -0.05]} rotation={[-0.2, 0.8, 0.15]}>
        <boxGeometry args={[0.14, 0.14, 0.14]} />
        <meshPhysicalMaterial color="#FFFFFF" transparent opacity={0.62} roughness={0.05} />
      </mesh>

      {/* Brushed Brass Reusable Straw */}
      <mesh position={[0.12, 0.35, 0.05]} rotation={[0.12, 0, -0.22]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.96, 16]} />
        <meshStandardMaterial color="#C58B57" roughness={0.22} metalness={0.9} />
      </mesh>
    </group>
  );
}

function ProceduralPastryCloche({
  hovered,
  inStock,
}: {
  hovered: boolean;
  inStock: boolean;
}) {
  const clocheRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!clocheRef.current) return;
    const targetY = hovered && inStock ? 0.52 : 0;
    const targetRotZ = hovered && inStock ? -0.08 : 0;
    clocheRef.current.position.y = MathUtils.lerp(
      clocheRef.current.position.y,
      targetY,
      Math.min(1, delta * 7)
    );
    clocheRef.current.rotation.z = MathUtils.lerp(
      clocheRef.current.rotation.z,
      targetRotZ,
      Math.min(1, delta * 7)
    );
  });

  return (
    <group position={[0, -0.14, 0]}>
      {/* Marble Pastry Plate */}
      <mesh position={[0, -0.16, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.72, 0.68, 0.05, 48]} />
        <meshStandardMaterial color="#F3EDE4" roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh position={[0, -0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.71, 0.012, 16, 64]} />
        <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* Cultured Brown Butter Croissant (layered crescent segments) */}
      <group position={[0, -0.02, 0]} rotation={[0, 0.25, 0]}>
        <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.14, 0.26, 8, 20]} />
          <meshStandardMaterial
            color={inStock ? "#C67D3B" : "#9F9388"}
            roughness={0.62}
          />
        </mesh>
        <mesh position={[-0.22, -0.01, 0.09]} rotation={[0.2, 0.45, Math.PI / 2.2]} castShadow>
          <capsuleGeometry args={[0.105, 0.18, 8, 16]} />
          <meshStandardMaterial
            color={inStock ? "#B86E2E" : "#968A80"}
            roughness={0.65}
          />
        </mesh>
        <mesh position={[0.22, -0.01, 0.09]} rotation={[-0.2, -0.45, -Math.PI / 2.2]} castShadow>
          <capsuleGeometry args={[0.105, 0.18, 8, 16]} />
          <meshStandardMaterial
            color={inStock ? "#B86E2E" : "#968A80"}
            roughness={0.65}
          />
        </mesh>
        {/* Golden Glaze Highlight Rings */}
        <mesh position={[0, 0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.145, 0.018, 10, 24]} />
          <meshStandardMaterial color={inStock ? "#DDA059" : "#ABA096"} roughness={0.45} />
        </mesh>
      </group>

      {/* Glass Cloche Dome (lifts on hover, frosts when Sold Out) */}
      <group ref={clocheRef}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.56, 48, 1, true]} />
          <meshPhysicalMaterial
            color={inStock ? "#FAF6F0" : "#D6CEC6"}
            transparent
            opacity={inStock ? 0.26 : 0.72}
            roughness={inStock ? 0.06 : 0.85}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <sphereGeometry args={[0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color={inStock ? "#FAF6F0" : "#D6CEC6"}
            transparent
            opacity={inStock ? 0.26 : 0.72}
            roughness={inStock ? 0.06 : 0.85}
            metalness={0.05}
          />
        </mesh>
        {/* Brass Finial Knob */}
        <mesh position={[0, 1.07, 0]} castShadow>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshStandardMaterial color="#C58B57" roughness={0.25} metalness={0.88} />
        </mesh>
        <mesh position={[0, 1.01, 0]}>
          <cylinderGeometry args={[0.025, 0.04, 0.06, 20]} />
          <meshStandardMaterial color="#C58B57" roughness={0.25} metalness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

function PedestalStage({
  hasPastryModel,
  productKey,
  temperature,
  size,
  milkLabel,
  hasExtraShot,
  hasCardamom,
  inStock,
}: TastingPedestalSceneProps) {
  const stageRef = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (!stageRef.current) return;
    const targetScale =
      productKey === "coffee" && size === "large" ? 1.14 : 1.0;
    const next = MathUtils.lerp(
      stageRef.current.scale.x,
      targetScale,
      Math.min(1, delta * 6)
    );
    stageRef.current.scale.setScalar(next);
  });

  return (
    <group
      ref={stageRef}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Studio Travertine & Brass Pedestal */}
      <mesh position={[0, -0.5, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 0.98, 0.34, 48]} />
        <meshStandardMaterial color="#E9DFD3" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.016, 16, 64]} />
        <meshStandardMaterial color="#C58B57" roughness={0.28} metalness={0.85} />
      </mesh>

      {productKey === "coffee" ? (
        temperature === "hot" ? (
          <HotCeramicMug
            milkLabel={milkLabel}
            hasExtraShot={hasExtraShot}
            hasCardamom={hasCardamom}
          />
        ) : (
          <IcedTumbler milkLabel={milkLabel} hasExtraShot={hasExtraShot} />
        )
      ) : (
        <GlbOrProcedural
          url="/models/pastry-cloche.glb"
          available={hasPastryModel}
          procedural={
            <ProceduralPastryCloche hovered={hovered} inStock={inStock} />
          }
        />
      )}
    </group>
  );
}

export default function TastingPedestalScene(props: TastingPedestalSceneProps) {
  return (
    <StudioCanvas
      className="h-[400px] w-full sm:h-[480px] rounded-3xl border border-warm-border bg-surface-alt/50"
      cameraPosition={[0, 0.72, 2.85]}
      fov={36}
      contactShadowY={-0.69}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Interactive Tasting Pedestal"
      ariaLabel="Interactive 3D Tasting Pedestal"
    >
      <PedestalStage {...props} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={1.15}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 2.1}
      />
    </StudioCanvas>
  );
}
