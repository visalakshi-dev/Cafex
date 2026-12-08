"use client";

import React from "react";
import dynamic from "next/dynamic";
import { PackageCheck, Rotate3d } from "lucide-react";
import type { CafeMenuItem } from "@/lib/catalog";
import { formatINR } from "@/lib/pricing";
import { useCafeStore } from "@/store/useCafeStore";

const BeanBag360Scene = dynamic(
  () => import("@/components/three/BeanBag360Scene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] w-full sm:h-[450px] rounded-3xl border border-warm-border bg-surface-alt/55 animate-pulse" />
    ),
  }
);

interface RoasteryShelfSectionProps {
  hasBeanModel: boolean;
  beanItem: CafeMenuItem;
}

export default function RoasteryShelfSection({
  hasBeanModel,
  beanItem,
}: RoasteryShelfSectionProps) {
  const selectedGrind = useCafeStore((s) => s.selectedGrind);
  const setSelectedGrind = useCafeStore((s) => s.setSelectedGrind);
  const addToCart = useCafeStore((s) => s.addToCart);

  const grindOptions =
    beanItem.modifiers.find((g) => g.group === "Grind")?.options ?? [];

  const handleAddBag = () => {
    if (!beanItem.inStock) return;
    addToCart({
      menuItemId: beanItem.id,
      slug: beanItem.slug,
      name: beanItem.name,
      quantity: 1,
      unitPricePaise: beanItem.basePricePaise,
      selectedModifiers: [{ group: "Grind", label: selectedGrind, delta: 0 }],
    });
  };

  return (
    <section
      id="roastery-shelf"
      className="border-b border-warm-border/70 bg-surface-alt/40 py-16 sm:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-12">
        {/* Left 360 Inspector */}
        <div className="lg:col-span-6 relative">
          <BeanBag360Scene
            hasModel={hasBeanModel}
            selectedGrind={selectedGrind}
          />
          <div className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-warm-border bg-oat-cream/90 px-3.5 py-1.5 text-[11px] font-medium text-muted-ink">
            <Rotate3d className="h-3.5 w-3.5 text-brass-dark" />
            <span>Drag to inspect 360° pouch</span>
          </div>
        </div>

        {/* Right Roastery Info & Grind Selector */}
        <div className="lg:col-span-6 space-y-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
            Roastery Shelf · Small-Batch Beans
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl text-espresso">
            {beanItem.name}
          </h2>
          <p className="text-base leading-relaxed text-muted-ink">
            {beanItem.description}
          </p>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-warm-border bg-surface p-4 text-center">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-ink">
                Origin
              </p>
              <p className="mt-0.5 text-xs font-semibold text-espresso">
                Chikmagalur, IN
              </p>
            </div>
            <div className="border-x border-warm-border">
              <p className="text-[11px] uppercase tracking-wider text-muted-ink">
                Elevation
              </p>
              <p className="mt-0.5 text-xs font-semibold text-espresso font-tabular">
                1,350 MASL
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-ink">
                Notes
              </p>
              <p className="mt-0.5 text-xs font-semibold text-espresso">
                Hazelnut &amp; Fig
              </p>
            </div>
          </div>

          {/* Grind Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
              Freshly Ground to Order
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {grindOptions.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSelectedGrind(opt.label)}
                  className={`rounded-xl border px-4 py-3 text-left text-xs font-semibold transition-all ${
                    selectedGrind === opt.label
                      ? "border-espresso bg-espresso text-oat-cream shadow-xs"
                      : "border-warm-border bg-surface text-espresso hover:border-brass"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div>
              <p className="text-xs text-muted-ink">250g Nitrogen-Flushed Pouch</p>
              <p className="text-3xl font-bold text-espresso font-tabular">
                {formatINR(beanItem.basePricePaise)}
              </p>
            </div>

            <button
              type="button"
              disabled={!beanItem.inStock}
              onClick={handleAddBag}
              className="inline-flex items-center gap-2 rounded-full bg-espresso px-7 py-3.5 text-sm font-semibold text-oat-cream transition-all hover:bg-brass-dark disabled:opacity-45"
            >
              <PackageCheck className="h-4 w-4 text-brass" />
              <span>Add Bag to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
