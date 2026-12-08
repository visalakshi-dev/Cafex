"use client";

import React, { useEffect, useRef } from "react";
import { Coffee, ShoppingBag, Volume2, VolumeX, MapPin } from "lucide-react";
import { useCafeHydrated, useCafeStore } from "@/store/useCafeStore";
import type { CafeConfigData } from "@/lib/catalog";

interface NavbarProps {
  config: CafeConfigData;
}

export default function Navbar({ config }: NavbarProps) {
  const hydrated = useCafeHydrated();
  const orderMode = useCafeStore((s) => s.orderMode);
  const tableNumber = useCafeStore((s) => s.tableNumber);
  const cart = useCafeStore((s) => s.cart);
  const isAmbiencePlaying = useCafeStore((s) => s.isAmbiencePlaying);
  const toggleAmbience = useCafeStore((s) => s.toggleAmbience);
  const toggleCart = useCafeStore((s) => s.toggleCart);
  const parseTableFromQuery = useCafeStore((s) => s.parseTableFromQuery);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      parseTableFromQuery(window.location.search);
    }
  }, [parseTableFromQuery]);

  // Subtle Web Audio warm cafe ambience pad when toggled on
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isAmbiencePlaying) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          const ctx = new AudioCtx();
          const masterGain = ctx.createGain();
          masterGain.gain.value = 0.035;

          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 420;

          // Warm Fmaj7 acoustic pad frequencies
          const freqs = [174.61, 220.0, 261.63, 329.63];
          freqs.forEach((f) => {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = f;
            osc.connect(filter);
            osc.start();
          });

          filter.connect(masterGain);
          masterGain.connect(ctx.destination);
          audioCtxRef.current = ctx;
          gainNodeRef.current = masterGain;
        } else if (audioCtxRef.current.state === "suspended") {
          void audioCtxRef.current.resume();
        }
        if (gainNodeRef.current) {
          gainNodeRef.current.gain.setTargetAtTime(
            0.035,
            audioCtxRef.current.currentTime,
            0.25
          );
        }
      } catch {
        // Ignore browser autoplay restriction errors gracefully
      }
    } else if (audioCtxRef.current && gainNodeRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        0.0001,
        audioCtxRef.current.currentTime,
        0.2
      );
    }
  }, [isAmbiencePlaying]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const totalItems = hydrated
    ? cart.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-warm-border/80 bg-oat-cream/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        {/* Brand */}
        <a href="#hero" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-oat-cream transition-transform group-hover:scale-105">
            <Coffee className="h-4 w-4 text-brass" />
          </span>
          <div>
            <span className="font-editorial text-2xl leading-none tracking-tight text-espresso">
              Kala &amp; Crema
            </span>
            <span className="hidden sm:block text-[11px] uppercase tracking-[0.16em] text-muted-ink">
              Artisan Roastery · Indiranagar
            </span>
          </div>
        </a>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-muted-ink">
          <a href="#signature-pour" className="hover:text-espresso transition-colors">
            Signature Pour
          </a>
          <a href="#tasting-pedestal" className="hover:text-espresso transition-colors">
            Customize
          </a>
          <a href="#roastery-shelf" className="hover:text-espresso transition-colors">
            Roastery
          </a>
          <a href="#cafe-diorama" className="hover:text-espresso transition-colors">
            Reserve Seat
          </a>
        </nav>

        {/* Status & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Live Open/Closed Pill */}
          <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-warm-border bg-surface px-3 py-1.5 text-xs font-medium text-espresso">
            <span
              className={`h-2 w-2 rounded-full ${
                config.isOpen ? "bg-sage animate-pulse" : "bg-terracotta"
              }`}
            />
            <span>{config.isOpen ? "Open · Brewing" : "Closed"}</span>
          </div>

          {/* Dine-In Table Badge (?table=N) */}
          {hydrated && orderMode === "dine_in" && tableNumber !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brass/50 bg-brass/15 px-3 py-1.5 text-xs font-semibold text-brass-dark font-tabular">
              <MapPin className="h-3.5 w-3.5" />
              <span>Table #{tableNumber}</span>
            </div>
          )}

          {/* Ambience Audio Toggle */}
          <button
            type="button"
            onClick={() => toggleAmbience()}
            aria-label={isAmbiencePlaying ? "Mute cafe ambience" : "Play cafe ambience"}
            title={isAmbiencePlaying ? "Ambience On" : "Ambience Off"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
              isAmbiencePlaying
                ? "border-brass bg-brass text-oat-cream"
                : "border-warm-border bg-surface text-muted-ink hover:text-espresso"
            }`}
          >
            {isAmbiencePlaying ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          {/* Cart Trigger */}
          <button
            type="button"
            onClick={() => toggleCart(true)}
            className="inline-flex items-center gap-2 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-oat-cream shadow-xs transition-all hover:bg-espresso/90 font-tabular"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-brass" />
            <span>Bag</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brass px-1.5 text-[11px] font-bold text-espresso">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
