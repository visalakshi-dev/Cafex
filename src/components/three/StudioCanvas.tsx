"use client";

import React, {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, useGLTF } from "@react-three/drei";

// Point Drei's GLTF loader to local Draco decoders in /public/draco/
useGLTF.setDecoderPath("/draco/");

export function isEveningLocalTime(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 18 || hour < 6;
}

const emptySubscribe = () => () => {};

function subscribeEveningTime(callback: () => void): () => void {
  const intervalId = window.setInterval(callback, 60_000);
  return () => window.clearInterval(intervalId);
}

interface CanvasErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("[StudioCanvas] 3D rendering error, showing 2D fallback:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface StudioCanvasProps {
  children: React.ReactNode;
  fallbackImage?: string;
  fallbackAlt?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  contactShadowY?: number;
  showContactShadows?: boolean;
  environmentIntensity?: number;
  ariaLabel?: string;
  /** Set true for above-the-fold Hero canvas; below-fold scenes lazy-mount within 350px of viewport. */
  eager?: boolean;
}

export default function StudioCanvas({
  children,
  fallbackImage = "/images/fallback-artisan-cup.svg",
  fallbackAlt = "Kala & Crema Artisan Cafe 3D Showcase",
  cameraPosition = [0, 0.8, 3.2],
  fov = 38,
  className = "w-full h-[500px]",
  contactShadowY = -0.75,
  showContactShadows = true,
  environmentIntensity,
  ariaLabel = "Interactive 3D Cafe Showcase",
  eager = false,
}: StudioCanvasProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isEvening = useSyncExternalStore(
    subscribeEveningTime,
    () => isEveningLocalTime(),
    () => false
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(eager);
  const [inViewport, setInViewport] = useState(eager);
  const [contextLost, setContextLost] = useState(false);

  const webglSupported = useMemo(() => {
    if (!mounted) return true;
    try {
      const probe = document.createElement("canvas");
      return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
    } catch {
      return false;
    }
  }, [mounted]);

  // Lazy-mount and pause off-screen WebGL loops to protect mobile GPU/battery
  useEffect(() => {
    if (!mounted) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setInViewport(visible);
        if (visible) {
          setHasEnteredViewport(true);
        }
      },
      { rootMargin: "350px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted]);

  const fallbackNode = (
    <div
      className={`${className} relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-warm-border bg-surface-alt p-6`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fallbackImage}
        alt={fallbackAlt}
        className="max-h-full max-w-full object-contain drop-shadow-sm"
      />
      <span className="mt-2 rounded-full bg-oat-cream/90 px-3 py-1 text-xs font-medium text-muted-ink">
        2D Studio Preview
      </span>
    </div>
  );

  if (!mounted) {
    return (
      <div
        className={`${className} relative flex items-center justify-center overflow-hidden rounded-3xl bg-surface-alt/60`}
        aria-label={ariaLabel}
      >
        <div className="h-8 w-8 animate-pulse rounded-full border-2 border-brass/40 border-t-brass" />
      </div>
    );
  }

  if (!webglSupported || contextLost) {
    return fallbackNode;
  }

  // Warm 3200K studio key light + golden-hour rim light (auto-warms 6 PM - 6 AM)
  const resolvedEnvIntensity = environmentIntensity ?? (isEvening ? 0.34 : 0.45);
  const shouldRenderCanvas = eager || hasEnteredViewport;

  return (
    <CanvasErrorBoundary fallback={fallbackNode}>
      <div
        ref={containerRef}
        className={`${className} relative overflow-hidden`}
        aria-label={ariaLabel}
        data-lighting-mood={isEvening ? "evening-3200k" : "daylight-warm"}
      >
        {!shouldRenderCanvas ? (
          <div className="flex h-full w-full items-center justify-center rounded-3xl bg-surface-alt/55">
            <div className="h-8 w-8 animate-pulse rounded-full border-2 border-brass/35 border-t-brass" />
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            shadows
            frameloop={inViewport || eager ? "always" : "never"}
            camera={{ position: cameraPosition, fov }}
            gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              const handleLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const handleRestored = () => {
                setContextLost(false);
              };
              dom.addEventListener("webglcontextlost", handleLost, false);
              dom.addEventListener("webglcontextrestored", handleRestored, false);
            }}
          >
            {/* Warm Artisan Studio Lighting */}
            <ambientLight
              intensity={isEvening ? 0.36 : 0.55}
              color={isEvening ? "#FFE5C4" : "#FFF3E0"}
            />

            {/* 3200K Studio Key Light */}
            <directionalLight
              position={[4, 6, 4]}
              intensity={isEvening ? 1.85 : 2.2}
              color={isEvening ? "#FFB978" : "#FFF6E9"}
              castShadow
              shadow-mapSize={[1024, 1024]}
              shadow-bias={-0.0005}
            />

            {/* Golden-Hour Rim Light */}
            <spotLight
              position={[-4, 3.2, -3]}
              intensity={isEvening ? 1.45 : 1.1}
              angle={0.55}
              penumbra={0.8}
              color="#C58B57"
            />

            {/* Subtle Warm Fill Light */}
            <pointLight
              position={[-2.5, 1.4, 2.5]}
              intensity={isEvening ? 0.55 : 0.35}
              color={isEvening ? "#E8A872" : "#F7E5D0"}
            />

            <Suspense fallback={null}>
              {children}
              <Environment preset="apartment" environmentIntensity={resolvedEnvIntensity} />
              {showContactShadows && (
                <ContactShadows
                  position={[0, contactShadowY, 0]}
                  opacity={isEvening ? 0.48 : 0.42}
                  scale={6}
                  blur={2.2}
                  far={4}
                  color="#2C1E16"
                />
              )}
            </Suspense>
          </Canvas>
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
