"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Layers, Plus } from "lucide-react";
import type { CafeMenuItem } from "@/lib/catalog";
import { formatINR } from "@/lib/pricing";
import { useCafeStore } from "@/store/useCafeStore";

const ExplodedDrinkScene = dynamic(
  () => import("@/components/three/ExplodedDrinkScene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] w-full sm:h-[500px] lg:h-[540px] rounded-3xl bg-surface-alt/55 animate-pulse" />
    ),
  }
);

gsap.registerPlugin(ScrollTrigger);

interface ExplodedDrinkSectionProps {
  hasSignatureModel: boolean;
  signatureItem: CafeMenuItem;
}

const INGREDIENT_CALLOUTS = [
  {
    step: "01",
    title: "Smoked Ceylon Cinnamon & Microfoam",
    detail:
      "Silky A2 or barista oat microfoam crowned with torched Ceylon cinnamon quill and wild star anise.",
  },
  {
    step: "02",
    title: "Double Ristretto Chikmagalur Espresso",
    detail:
      "Pulled at 9 bars from shade-grown Ratnagiri Estate Arabica for syrupy dark-cocoa crema.",
  },
  {
    step: "03",
    title: "Hand-Whisked Palm Jaggery & Milk",
    detail:
      "Single-origin Tamil Nadu palm jaggery reduction layered slowly beneath chilled velvety milk.",
  },
  {
    step: "04",
    title: "Hand-Blown Double-Wall Glass",
    detail:
      "Borosilicate thermal insulation keeps the crema warm while crystal ice cubes remain sharp.",
  },
];

export default function ExplodedDrinkSection({
  hasSignatureModel,
  signatureItem,
}: ExplodedDrinkSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const addToCart = useCafeStore((s) => s.addToCart);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top top+=80",
        end: "bottom bottom-=80",
        scrub: 0.45,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          const idx = Math.min(
            INGREDIENT_CALLOUTS.length - 1,
            Math.floor(self.progress * INGREDIENT_CALLOUTS.length)
          );
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const handleQuickAdd = () => {
    if (!signatureItem.inStock) return;
    addToCart({
      menuItemId: signatureItem.id,
      slug: signatureItem.slug,
      name: signatureItem.name,
      quantity: 1,
      unitPricePaise: signatureItem.basePricePaise + 2000,
      selectedModifiers: [
        { group: "Temperature", label: "Iced Tumbler", delta: 2000 },
        { group: "Size", label: "Regular (240ml)", delta: 0 },
        { group: "Milk", label: "Farm Whole Milk", delta: 0 },
      ],
    });
  };

  return (
    <section
      id="signature-pour"
      ref={sectionRef}
      className="relative border-b border-warm-border/70 bg-surface-alt/45 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Section Header */}
        <div className="mb-12 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
            <Layers className="h-3.5 w-3.5" />
            <span>Anatomy of Our Signature Pour</span>
          </div>
          <h2 className="font-editorial text-4xl sm:text-5xl text-espresso">
            Monsoon Jaggery Cinnamon Latte
          </h2>
          <p className="text-base text-muted-ink">
            Scroll to separate every aromatic layer—from palm jaggery reduction
            to 9-bar Chikmagalur ristretto.
          </p>
        </div>

        {/* Sticky 3D Canvas + Scroll Callouts */}
        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Left Sticky 3D Viewport */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-warm-border bg-oat-cream p-2 shadow-sm">
              <ExplodedDrinkScene
                hasModel={hasSignatureModel}
                progressRef={progressRef}
              />
            </div>
          </div>

          {/* Right Scrollable Ingredient Callouts */}
          <div className="lg:col-span-5 space-y-6 lg:py-8">
            {INGREDIENT_CALLOUTS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={item.step}
                  className={`rounded-2xl border p-6 transition-all duration-300 ${
                    isActive
                      ? "border-brass bg-surface shadow-md scale-[1.01]"
                      : "border-warm-border bg-surface/65 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-brass-dark font-tabular">
                      LAYER {item.step}
                    </span>
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-brass" />
                    )}
                  </div>
                  <h3 className="mt-2 font-editorial text-2xl text-espresso">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-ink">
                    {item.detail}
                  </p>
                </div>
              );
            })}

            {/* Conversion CTA */}
            <div className="rounded-2xl border border-warm-border bg-espresso p-6 text-oat-cream shadow-md">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-brass">
                    House Signature
                  </p>
                  <p className="mt-1 text-lg font-semibold font-tabular">
                    {formatINR(signatureItem.basePricePaise)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href="#tasting-pedestal"
                    className="rounded-full border border-oat-cream/25 px-4 py-2.5 text-xs font-semibold text-oat-cream hover:bg-oat-cream/10"
                  >
                    Customize
                  </a>
                  <button
                    type="button"
                    disabled={!signatureItem.inStock}
                    onClick={handleQuickAdd}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brass px-5 py-2.5 text-xs font-bold text-espresso transition-colors hover:bg-brass/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {signatureItem.inStock ? "Add Signature" : "Sold Out"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
