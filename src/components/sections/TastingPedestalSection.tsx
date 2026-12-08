"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Coffee, Croissant, Sparkles } from "lucide-react";
import type { CafeMenuItem } from "@/lib/catalog";
import { computeUnitPricePaise, formatINR, type SelectedModifier } from "@/lib/pricing";
import { useCafeStore } from "@/store/useCafeStore";

const TastingPedestalScene = dynamic(
  () => import("@/components/three/TastingPedestalScene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[400px] w-full sm:h-[480px] rounded-3xl border border-warm-border bg-surface-alt/55 animate-pulse" />
    ),
  }
);

interface TastingPedestalSectionProps {
  hasPastryModel: boolean;
  coffeeItem: CafeMenuItem;
  pastryItem: CafeMenuItem;
}

export default function TastingPedestalSection({
  hasPastryModel,
  coffeeItem,
  pastryItem,
}: TastingPedestalSectionProps) {
  const activeProductKey = useCafeStore((s) => s.activeProductKey);
  const activeTemperature = useCafeStore((s) => s.activeTemperature);
  const activeSize = useCafeStore((s) => s.activeSize);
  const setActiveProductKey = useCafeStore((s) => s.setActiveProductKey);
  const set3DDrinkPreview = useCafeStore((s) => s.set3DDrinkPreview);
  const addToCart = useCafeStore((s) => s.addToCart);

  const [selectedMilk, setSelectedMilk] = useState("Farm Whole Milk");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedPastryServe, setSelectedPastryServe] = useState("Warmed");

  const activeItem = activeProductKey === "coffee" ? coffeeItem : pastryItem;
  const inStock = activeItem.inStock;

  const selectedModifiers = useMemo<SelectedModifier[]>(() => {
    if (activeProductKey === "coffee") {
      const mods: SelectedModifier[] = [];
      const tempOpt =
        activeTemperature === "hot"
          ? { label: "Hot Ceramic", delta: 0 }
          : { label: "Iced Tumbler", delta: 2000 };
      mods.push({ group: "Temperature", ...tempOpt });

      const sizeOpt =
        activeSize === "regular"
          ? { label: "Regular (240ml)", delta: 0 }
          : { label: "Large (340ml)", delta: 5000 };
      mods.push({ group: "Size", ...sizeOpt });

      const milkGroup = coffeeItem.modifiers.find((g) => g.group === "Milk");
      const milkOpt = milkGroup?.options.find((o) => o.label === selectedMilk);
      if (milkOpt) {
        mods.push({ group: "Milk", label: milkOpt.label, delta: milkOpt.delta });
      }

      const addonGroup = coffeeItem.modifiers.find((g) => g.group === "Add-ons");
      selectedAddons.forEach((label) => {
        const opt = addonGroup?.options.find((o) => o.label === label);
        if (opt) {
          mods.push({ group: "Add-ons", label: opt.label, delta: opt.delta });
        }
      });

      return mods;
    }

    const serveGroup = pastryItem.modifiers.find((g) => g.group === "Serve");
    const serveOpt = serveGroup?.options.find((o) => o.label === selectedPastryServe);
    return serveOpt
      ? [{ group: "Serve", label: serveOpt.label, delta: serveOpt.delta }]
      : [];
  }, [
    activeProductKey,
    activeSize,
    activeTemperature,
    coffeeItem.modifiers,
    pastryItem.modifiers,
    selectedAddons,
    selectedMilk,
    selectedPastryServe,
  ]);

  const unitPricePaise = computeUnitPricePaise(
    activeItem.basePricePaise,
    selectedModifiers
  );

  const toggleAddon = (label: string) => {
    setSelectedAddons((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const handleAdd = () => {
    if (!inStock) return;
    addToCart({
      menuItemId: activeItem.id,
      slug: activeItem.slug,
      name: activeItem.name,
      quantity: 1,
      unitPricePaise,
      selectedModifiers,
    });
  };

  return (
    <section
      id="tasting-pedestal"
      className="border-b border-warm-border/70 bg-oat-cream py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
              Interactive Tasting Pedestal
            </span>
            <h2 className="mt-2 font-editorial text-4xl sm:text-5xl text-espresso">
              Tailor Your Cup or Pastry
            </h2>
          </div>

          {/* Product Switcher */}
          <div className="inline-flex rounded-full border border-warm-border bg-surface p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveProductKey("coffee")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                activeProductKey === "coffee"
                  ? "bg-espresso text-oat-cream"
                  : "text-muted-ink hover:text-espresso"
              }`}
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Artisan Coffee</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveProductKey("pastry")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                activeProductKey === "pastry"
                  ? "bg-espresso text-oat-cream"
                  : "text-muted-ink hover:text-espresso"
              }`}
            >
              <Croissant className="h-3.5 w-3.5" />
              <span>Pastry Cloche</span>
            </button>
          </div>
        </div>

        {/* Split-Screen Customizer */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left: 3D Rotating Studio Pedestal */}
          <div className="lg:col-span-7 relative">
            <TastingPedestalScene
              hasPastryModel={hasPastryModel}
              productKey={activeProductKey}
              temperature={activeTemperature}
              size={activeSize}
              milkLabel={selectedMilk}
              hasExtraShot={selectedAddons.includes("Extra Espresso Shot")}
              hasCardamom={selectedAddons.includes("Cardamom Dust")}
              inStock={inStock}
            />
            <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-warm-border bg-oat-cream/90 px-3.5 py-1.5 text-[11px] font-medium text-muted-ink backdrop-blur-xs">
              <span>
                {activeProductKey === "pastry"
                  ? inStock
                    ? "Hover cloche to lift glass dome · Drag to orbit"
                    : "Sold Out · Cloche sealed"
                  : "Drag to inspect 360° · Swaps Hot Ceramic ↔ Iced Tumbler live"}
              </span>
            </div>
          </div>

          {/* Right: 2D Modifiers & Live Pricing */}
          <div className="lg:col-span-5 rounded-3xl border border-warm-border bg-surface p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-brass-dark">
                  {activeItem.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    inStock
                      ? "bg-sage/15 text-sage"
                      : "bg-terracotta/15 text-terracotta"
                  }`}
                >
                  {inStock ? "Freshly Available" : "Sold Out"}
                </span>
              </div>
              <h3 className="mt-1 font-editorial text-3xl text-espresso">
                {activeItem.name}
              </h3>
              <p className="mt-2 text-sm text-muted-ink leading-relaxed">
                {activeItem.description}
              </p>
            </div>

            {activeProductKey === "coffee" ? (
              <div className="space-y-5">
                {/* Temperature */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                    Vessel &amp; Temperature
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => set3DDrinkPreview("hot", activeSize)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all font-tabular ${
                        activeTemperature === "hot"
                          ? "border-espresso bg-espresso text-oat-cream"
                          : "border-warm-border bg-oat-cream/60 text-espresso hover:border-brass"
                      }`}
                    >
                      <div>Hot Ceramic</div>
                      <div className="text-[11px] opacity-75">Included</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => set3DDrinkPreview("iced", activeSize)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all font-tabular ${
                        activeTemperature === "iced"
                          ? "border-espresso bg-espresso text-oat-cream"
                          : "border-warm-border bg-oat-cream/60 text-espresso hover:border-brass"
                      }`}
                    >
                      <div>Iced Tumbler</div>
                      <div className="text-[11px] opacity-75">+₹20</div>
                    </button>
                  </div>
                </div>

                {/* Size */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                    Pour Size
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => set3DDrinkPreview(activeTemperature, "regular")}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all font-tabular ${
                        activeSize === "regular"
                          ? "border-espresso bg-espresso text-oat-cream"
                          : "border-warm-border bg-oat-cream/60 text-espresso hover:border-brass"
                      }`}
                    >
                      <div>Regular (240ml)</div>
                      <div className="text-[11px] opacity-75">Base</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => set3DDrinkPreview(activeTemperature, "large")}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all font-tabular ${
                        activeSize === "large"
                          ? "border-espresso bg-espresso text-oat-cream"
                          : "border-warm-border bg-oat-cream/60 text-espresso hover:border-brass"
                      }`}
                    >
                      <div>Large (340ml)</div>
                      <div className="text-[11px] opacity-75">+₹50</div>
                    </button>
                  </div>
                </div>

                {/* Milk */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                    Milk Pairing
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(coffeeItem.modifiers.find((g) => g.group === "Milk")?.options ?? []).map(
                      (opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSelectedMilk(opt.label)}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all font-tabular ${
                            selectedMilk === opt.label
                              ? "border-brass bg-brass/20 text-espresso"
                              : "border-warm-border bg-oat-cream/50 text-muted-ink hover:text-espresso"
                          }`}
                        >
                          {opt.label}
                          {opt.delta > 0 ? ` (+${formatINR(opt.delta)})` : ""}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Add-ons */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                    Artisan Add-ons
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(coffeeItem.modifiers.find((g) => g.group === "Add-ons")?.options ?? []).map(
                      (opt) => {
                        const checked = selectedAddons.includes(opt.label);
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => toggleAddon(opt.label)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-all font-tabular ${
                              checked
                                ? "border-brass bg-brass/15 text-espresso"
                                : "border-warm-border bg-oat-cream/40 text-muted-ink"
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            <span className="ml-1.5 flex items-center gap-1 font-semibold">
                              +{formatINR(opt.delta)}
                              {checked && <Check className="h-3 w-3 text-brass-dark" />}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                  Serving Preference
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {(pastryItem.modifiers.find((g) => g.group === "Serve")?.options ?? []).map(
                    (opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedPastryServe(opt.label)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold transition-all font-tabular ${
                          selectedPastryServe === opt.label
                            ? "border-espresso bg-espresso text-oat-cream"
                            : "border-warm-border bg-oat-cream/60 text-espresso hover:border-brass"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span>
                          {opt.delta > 0 ? `+${formatINR(opt.delta)}` : "Included"}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Total & Add CTA */}
            <div className="flex items-center justify-between border-t border-warm-border pt-5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-ink">
                  Item Price
                </p>
                <p className="text-2xl font-bold text-espresso font-tabular">
                  {formatINR(unitPricePaise)}
                </p>
              </div>
              <button
                type="button"
                disabled={!inStock}
                onClick={handleAdd}
                className="inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-semibold text-oat-cream transition-all hover:bg-brass-dark disabled:cursor-not-allowed disabled:bg-muted-ink/40"
              >
                <Sparkles className="h-4 w-4 text-brass" />
                <span>{inStock ? "Add to Order" : "Sold Out"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
