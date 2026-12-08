"use client";

import React from "react";
import { ArrowDownRight, CalendarClock, Sparkles } from "lucide-react";
import HeroMugScene from "@/components/three/HeroMugScene";
import type { CafeConfigData } from "@/lib/catalog";
import { useCafeStore } from "@/store/useCafeStore";

interface HeroSectionProps {
  hasHeroModel: boolean;
  config: CafeConfigData;
}

export default function HeroSection({ hasHeroModel, config }: HeroSectionProps) {
  const setOrderMode = useCafeStore((s) => s.setOrderMode);

  const handleOrderPickup = () => {
    setOrderMode("pickup");
    const target = document.getElementById("tasting-pedestal");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-warm-border/70 bg-oat-cream py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-12">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-warm-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-espresso shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-sage animate-pulse" />
            <span>Brewing Fresh · Chikmagalur Single Estate</span>
          </div>

          <h1 className="font-editorial text-5xl sm:text-6xl lg:text-7xl leading-[0.98] text-espresso">
            Small-batch coffee,
            <span className="block italic text-brass-dark">
              crafted in warm light.
            </span>
          </h1>

          <p className="max-w-xl text-base sm:text-lg leading-relaxed text-muted-ink">
            From hand-whisked palm jaggery lattes to 27-layer cultured butter
            viennoiserie. Inspect every pour in interactive 3D, reserve your
            sunlit seat, and order straight from your table.
          </p>

          {/* Live Chalkboard Feature Pill */}
          <div className="rounded-2xl border border-warm-border bg-surface-alt/75 p-4 max-w-md">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brass-dark">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{config.chalkboardTitle}</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-espresso font-tabular">
              {config.chalkboardSubtitle}
            </p>
          </div>

          {/* Quick CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={handleOrderPickup}
              className="inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-semibold text-oat-cream shadow-sm transition-all hover:bg-brass-dark"
            >
              <span>Order Pickup</span>
              <ArrowDownRight className="h-4 w-4 text-brass" />
            </button>

            <a
              href="#cafe-diorama"
              className="inline-flex items-center gap-2 rounded-full border border-espresso/20 bg-surface px-6 py-3.5 text-sm font-semibold text-espresso transition-all hover:border-brass hover:bg-surface-alt"
            >
              <CalendarClock className="h-4 w-4 text-brass-dark" />
              <span>Reserve a Seat</span>
            </a>
          </div>
        </div>

        {/* Right 3D Centerpiece Column */}
        <div className="lg:col-span-6 relative">
          <div className="relative rounded-3xl border border-warm-border bg-surface-alt/55 p-2 shadow-sm">
            <HeroMugScene hasModel={hasHeroModel} />
            <div className="pointer-events-none absolute bottom-5 left-5 rounded-full border border-warm-border bg-oat-cream/90 px-3.5 py-1.5 text-[11px] font-medium text-muted-ink backdrop-blur-xs">
              Move cursor to tilt · Evening 3200K mood auto-syncs after 6 PM
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
