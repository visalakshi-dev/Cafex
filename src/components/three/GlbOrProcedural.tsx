"use client";

import React, { Component, Suspense, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import type { Object3D } from "three";

interface ModelErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<
  ModelErrorBoundaryProps,
  ModelErrorBoundaryState
> {
  constructor(props: ModelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface LoadedGlbProps {
  url: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onSceneReady?: (root: Object3D) => void;
}

function LoadedGlb({
  url,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onSceneReady,
}: LoadedGlbProps) {
  const gltf = useGLTF(url);
  const cloned = useMemo(() => {
    const copy = gltf.scene.clone(true);
    copy.traverse((child) => {
      if ("isMesh" in child && child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    if (onSceneReady) {
      onSceneReady(copy);
    }
    return copy;
  }, [gltf.scene, onSceneReady]);

  return (
    <primitive
      object={cloned}
      scale={scale}
      position={position}
      rotation={rotation}
    />
  );
}

export interface GlbOrProceduralProps {
  url: string;
  available: boolean;
  procedural: React.ReactNode;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onSceneReady?: (root: Object3D) => void;
}

export default function GlbOrProcedural({
  url,
  available,
  procedural,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onSceneReady,
}: GlbOrProceduralProps) {
  if (!available) {
    return <>{procedural}</>;
  }

  return (
    <ModelErrorBoundary fallback={procedural}>
      <Suspense fallback={procedural}>
        <LoadedGlb
          url={url}
          scale={scale}
          position={position}
          rotation={rotation}
          onSceneReady={onSceneReady}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
