"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Award, Disc3, Pause, Play, Search } from "lucide-react";
import type { CafeConfigData } from "@/lib/catalog";
import { useCafeStore } from "@/store/useCafeStore";

const LoyaltyCard3DScene = dynamic(
  () => import("@/components/three/LoyaltyCard3DScene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[320px] w-full sm:h-[360px] rounded-3xl border border-warm-border bg-surface-alt/55 animate-pulse" />
    ),
  }
);

interface LoyaltyPulseSectionProps {
  config: CafeConfigData;
}

export default function LoyaltyPulseSection({
  config,
}: LoyaltyPulseSectionProps) {
  const isAmbiencePlaying = useCafeStore((s) => s.isAmbiencePlaying);
  const toggleAmbience = useCafeStore((s) => s.toggleAmbience);

  const [phoneInput, setPhoneInput] = useState("");
  const [stamps, setStamps] = useState(7);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) return;
    setIsChecking(true);
    setLookupStatus(null);

    try {
      const res = await fetch(
        `/api/loyalty?phone=${encodeURIComponent(phoneInput.trim())}`
      );
      const data = (await res.json()) as {
        error?: string;
        stamps?: number;
        points?: number;
        configured?: boolean;
      };
      if (!res.ok) {
        setLookupStatus(data.error ?? "Enter a 10-digit phone number.");
        return;
      }
      if (!data.configured) {
        setLookupStatus("Showing preview balance (7/10 stamps).");
        return;
      }
      const earned = data.stamps ?? 0;
      setStamps(earned % 10 === 0 && earned > 0 ? 10 : earned % 10);
      setLookupStatus(
        `${earned} lifetime stamps · ${data.points ?? 0} pts credited.`
      );
    } catch {
      setLookupStatus("Could not check balance right now.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <section id="cafe-pulse" className="bg-surface-alt/50 py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-12">
        {/* Left: 3D Metallic Loyalty Card */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
            <Award className="h-3.5 w-3.5" />
            <span>Kala &amp; Crema Reserve</span>
          </div>
          <h2 className="font-editorial text-4xl text-espresso">
            Collect 10 Stamps, Pour On Us
          </h2>
          <LoyaltyCard3DScene stamps={stamps} maxStamps={10} />

          <form
            onSubmit={handleLookup}
            className="flex flex-wrap items-center gap-2 pt-1"
          >
            <input
              type="tel"
              placeholder="Check stamps by phone (+91)"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              className="flex-1 min-w-[200px] rounded-full border border-warm-border bg-surface px-4 py-2 text-xs text-espresso placeholder:text-muted-ink/70 font-tabular"
            />
            <button
              type="submit"
              disabled={isChecking}
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-oat-cream hover:bg-brass-dark transition-colors disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{isChecking ? "Checking..." : "Check Stamps"}</span>
            </button>
          </form>

          <p className="text-xs text-muted-ink font-tabular">
            {lookupStatus ??
              `Every paid order automatically credits loyalty stamps to your phone number (${stamps} / 10 shown).`}
          </p>
        </div>

        {/* Right: Now Playing Spinning Vinyl Bar */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-warm-border bg-espresso p-7 sm:p-9 text-oat-cream shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-brass/40 bg-brass/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brass">
                Now Playing in Cafe
              </span>
              <span className="text-xs text-oat-cream/65">
                Live Turntable Sync
              </span>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center gap-7">
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <div
                  className={`flex h-36 w-36 items-center justify-center rounded-full border-4 border-[#2E2621] bg-[#120F0D] shadow-xl ${
                    isAmbiencePlaying ? "animate-[spin_4s_linear_infinite]" : ""
                  }`}
                >
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border border-oat-cream/10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brass text-espresso">
                      <Disc3 className="h-6 w-6" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 text-center sm:text-left space-y-3">
                <h3 className="font-editorial text-3xl leading-tight text-oat-cream">
                  {config.nowPlayingTrack}
                </h3>
                <p className="text-sm text-oat-cream/70">
                  Warm analog lo-fi &amp; acoustic grooves streaming in our
                  Indiranagar roastery bar.
                </p>
                <button
                  type="button"
                  onClick={() => toggleAmbience()}
                  className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-2.5 text-xs font-bold text-espresso transition-transform hover:scale-[1.02]"
                >
                  {isAmbiencePlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Cafe Ambience</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Cafe Ambience</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
