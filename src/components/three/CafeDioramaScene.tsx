"use client";

import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group } from "three";
import StudioCanvas from "./StudioCanvas";
import GlbOrProcedural from "./GlbOrProcedural";
import type { CafeTable } from "@/lib/catalog";

interface CafeDioramaSceneProps {
  hasModel: boolean;
  tables: CafeTable[];
  bookedTableNumbers: number[];
  selectedTableNumber: number | null;
  onSelectTable: (table: CafeTable) => void;
}

const POD_COORDS: Record<number, [number, number, number]> = {
  1: [-1.25, 0.05, -0.78], // Window Bar 1
  2: [-0.35, 0.05, -0.78], // Window Bar 2
  3: [-0.95, 0.05, 0.45],  // Oak Booth 1
  4: [0.15, 0.05, 0.45],   // Oak Booth 2
  5: [1.35, 0.05, -0.35],  // Patio 1
  6: [1.35, 0.05, 0.62],   // Patio 2
};

function SeatingPod({
  table,
  isBooked,
  isSelected,
  onSelect,
}: {
  table: CafeTable;
  isBooked: boolean;
  isSelected: boolean;
  onSelect: (table: CafeTable) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<Group>(null);
  const coords = POD_COORDS[table.tableNumber] ?? [0, 0.05, 0];

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetY = isSelected ? coords[1] + 0.08 : hovered && !isBooked ? coords[1] + 0.04 : coords[1];
    groupRef.current.position.y = MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 9)
    );
  });

  const surfaceColor = isBooked
    ? "#9B9189"
    : isSelected
      ? "#C58B57"
      : hovered
        ? "#D9A875"
        : table.zoneLabel === "Patio"
          ? "#B85D43"
          : "#8A5E3B";

  return (
    <group
      ref={groupRef}
      position={coords}
      onClick={(e) => {
        e.stopPropagation();
        if (!isBooked && table.isActive) {
          onSelect(table);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isBooked ? "not-allowed" : "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {/* Selection Halo */}
      {isSelected && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.34, 0.4, 32]} />
          <meshBasicMaterial color="#C58B57" transparent opacity={0.9} />
        </mesh>
      )}

      {/* Table Top */}
      {table.zoneLabel === "Oak Booth" ? (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.05, 0.42]} />
            <meshStandardMaterial color={surfaceColor} roughness={0.45} />
          </mesh>
          {/* Table Leg */}
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 0.2, 16]} />
            <meshStandardMaterial color="#1C1714" roughness={0.5} />
          </mesh>
          {/* Booth Cushions */}
          <mesh position={[0, 0.12, -0.28]} castShadow>
            <boxGeometry args={[0.64, 0.22, 0.14]} />
            <meshStandardMaterial color={isBooked ? "#8A827B" : "#4A3528"} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.12, 0.28]} castShadow>
            <boxGeometry args={[0.64, 0.22, 0.14]} />
            <meshStandardMaterial color={isBooked ? "#8A827B" : "#4A3528"} roughness={0.75} />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.04, 28]} />
            <meshStandardMaterial color={surfaceColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 0.24, 16]} />
            <meshStandardMaterial color="#1C1714" roughness={0.45} />
          </mesh>
          {/* Bistro Stools */}
          <mesh position={[-0.28, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 20]} />
            <meshStandardMaterial color={isBooked ? "#8E847C" : "#5C402D"} roughness={0.65} />
          </mesh>
          <mesh position={[0.28, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 20]} />
            <meshStandardMaterial color={isBooked ? "#8E847C" : "#5C402D"} roughness={0.65} />
          </mesh>
        </group>
      )}

      {/* Floating Minimalist Table Tag */}
      {(hovered || isSelected) && (
        <Html position={[0, 0.56, 0]} center distanceFactor={6}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-warm-border bg-espresso px-3 py-1 text-[11px] font-medium text-oat-cream shadow-md font-tabular">
            #{table.tableNumber} · {table.zoneLabel} ({table.capacity}p){" "}
            {isBooked ? "· Booked" : ""}
          </div>
        </Html>
      )}
    </group>
  );
}

function ProceduralDiorama({
  tables,
  bookedTableNumbers,
  selectedTableNumber,
  onSelectTable,
}: Omit<CafeDioramaSceneProps, "hasModel">) {
  return (
    <group position={[0, -0.25, 0]} rotation={[0.08, -0.35, 0]}>
      {/* Main Architectural Oak Floor Slab */}
      <mesh position={[-0.35, -0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.9, 0.1, 2.3]} />
        <meshStandardMaterial color="#EFE8DF" roughness={0.8} />
      </mesh>

      {/* Patio Stone Deck (Right Side) */}
      <mesh position={[1.4, -0.055, 0.1]} receiveShadow castShadow>
        <boxGeometry args={[1.05, 0.09, 2.1]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.85} />
      </mesh>

      {/* Espresso Bar Counter (Back Right Interior) */}
      <mesh position={[0.48, 0.22, -0.78]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.44, 0.42]} />
        <meshStandardMaterial color="#2A201B" roughness={0.55} />
      </mesh>
      <mesh position={[0.48, 0.45, -0.78]} castShadow>
        <boxGeometry args={[0.96, 0.04, 0.46]} />
        <meshStandardMaterial color="#C58B57" roughness={0.3} metalness={0.78} />
      </mesh>

      {/* Sunlit Architectural Window Frame (Back Left) */}
      <mesh position={[-0.8, 0.52, -1.12]} castShadow>
        <boxGeometry args={[1.95, 1.05, 0.06]} />
        <meshStandardMaterial color="#F7F3EE" roughness={0.5} />
      </mesh>
      <mesh position={[-0.8, 0.52, -1.1]}>
        <boxGeometry args={[1.75, 0.85, 0.07]} />
        <meshPhysicalMaterial
          color="#FFF3DF"
          transparent
          opacity={0.45}
          roughness={0.1}
        />
      </mesh>

      {/* Planter Box Greenery */}
      <mesh position={[0.92, 0.16, -0.9]} castShadow>
        <boxGeometry args={[0.26, 0.26, 0.26]} />
        <meshStandardMaterial color="#B85D43" roughness={0.75} />
      </mesh>
      <mesh position={[0.92, 0.36, -0.9]} castShadow>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#4B6B53" roughness={0.8} />
      </mesh>

      {/* 6 Interactive Seating Pods */}
      {tables.map((table) => (
        <SeatingPod
          key={table.id}
          table={table}
          isBooked={bookedTableNumbers.includes(table.tableNumber)}
          isSelected={selectedTableNumber === table.tableNumber}
          onSelect={onSelectTable}
        />
      ))}
    </group>
  );
}

export default function CafeDioramaScene(props: CafeDioramaSceneProps) {
  return (
    <StudioCanvas
      className="h-[410px] w-full sm:h-[470px] rounded-3xl border border-warm-border bg-surface-alt/50"
      cameraPosition={[0, 2.35, 3.65]}
      fov={35}
      contactShadowY={-0.36}
      fallbackImage="/images/fallback-artisan-cup.svg"
      fallbackAlt="Kala & Crema Interactive Cafe Floorplan"
      ariaLabel="Interactive 3D Cafe Seating Diorama"
    >
      <GlbOrProcedural
        url="/models/cafe-diorama.glb"
        available={props.hasModel}
        procedural={
          <ProceduralDiorama
            tables={props.tables}
            bookedTableNumbers={props.bookedTableNumbers}
            selectedTableNumber={props.selectedTableNumber}
            onSelectTable={props.onSelectTable}
          />
        }
      />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.4}
        minAzimuthAngle={-Math.PI / 4}
        maxAzimuthAngle={Math.PI / 4}
      />
    </StudioCanvas>
  );
}
