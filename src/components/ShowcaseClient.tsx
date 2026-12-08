"use client";

import React, { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/ui/Navbar";
import CartDrawer from "@/components/ui/CartDrawer";
import HeroSection from "@/components/sections/HeroSection";
import ExplodedDrinkSection from "@/components/sections/ExplodedDrinkSection";
import TastingPedestalSection from "@/components/sections/TastingPedestalSection";
import RoasteryShelfSection from "@/components/sections/RoasteryShelfSection";
import CafeDioramaSection from "@/components/sections/CafeDioramaSection";
import LoyaltyPulseSection from "@/components/sections/LoyaltyPulseSection";
import {
  DEFAULT_CAFE_TABLES,
  DEFAULT_MENU_ITEMS,
  type CafeConfigData,
  type CafeMenuItem,
  type CafeTable,
} from "@/lib/catalog";
import type { AvailableModels } from "@/lib/models";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  mapConfigRow,
  mapMenuItemRow,
  type DbCafeConfigRow,
  type DbMenuItemRow,
} from "@/lib/supabase/queries";

interface ShowcaseClientProps {
  models: AvailableModels;
  initialConfig: CafeConfigData;
  initialMenuItems: CafeMenuItem[];
  initialTables: CafeTable[];
  supabaseConfigured: boolean;
}

export default function ShowcaseClient({
  models,
  initialConfig,
  initialMenuItems,
  initialTables,
  supabaseConfigured,
}: ShowcaseClientProps) {
  const [config, setConfig] = useState<CafeConfigData>(initialConfig);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>(initialMenuItems);
  const [tables] = useState<CafeTable[]>(
    initialTables.length > 0 ? initialTables : DEFAULT_CAFE_TABLES
  );
  const [reservationRefreshKey, setReservationRefreshKey] = useState(0);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("cafe-live-pulse")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cafe_config" },
        (payload) => {
          const row = payload.new as DbCafeConfigRow | undefined;
          if (row && typeof row.is_open === "boolean") {
            setConfig(mapConfigRow(row));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "menu_items" },
        (payload) => {
          const row = payload.new as DbMenuItemRow | undefined;
          if (!row || !row.id) return;
          const mapped = mapMenuItemRow(row);
          setMenuItems((prev) => {
            const exists = prev.some((item) => item.id === mapped.id);
            if (exists) {
              return prev.map((item) => (item.id === mapped.id ? mapped : item));
            }
            return [...prev, mapped];
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reservations" },
        () => {
          setReservationRefreshKey((k) => k + 1);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const signatureCoffee = useMemo(
    () =>
      menuItems.find((m) => m.slug === "monsoon-jaggery-latte") ??
      menuItems.find((m) => m.category === "coffee") ??
      DEFAULT_MENU_ITEMS[0],
    [menuItems]
  );

  const pastryItem = useMemo(
    () =>
      menuItems.find((m) => m.category === "pastry") ??
      DEFAULT_MENU_ITEMS[2],
    [menuItems]
  );

  const beanItem = useMemo(
    () =>
      menuItems.find((m) => m.category === "beans") ??
      DEFAULT_MENU_ITEMS[3],
    [menuItems]
  );

  return (
    <div className="min-h-screen flex flex-col bg-oat-cream text-espresso">
      <Navbar config={config} />

      <main className="flex-1">
        <HeroSection hasHeroModel={models.heroMug} config={config} />

        <ExplodedDrinkSection
          hasSignatureModel={models.signatureDrink}
          signatureItem={signatureCoffee}
        />

        <TastingPedestalSection
          hasPastryModel={models.pastryCloche}
          coffeeItem={signatureCoffee}
          pastryItem={pastryItem}
        />

        <RoasteryShelfSection
          hasBeanModel={models.beanBag}
          beanItem={beanItem}
        />

        <CafeDioramaSection
          hasDioramaModel={models.cafeDiorama}
          tables={tables}
          refreshTrigger={reservationRefreshKey}
          supabaseConfigured={supabaseConfigured}
        />

        <LoyaltyPulseSection config={config} />
      </main>

      <footer className="border-t border-warm-border bg-oat-cream px-4 py-10 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-ink">
          <p className="font-editorial text-lg text-espresso">
            Kala &amp; Crema · Small-Batch Indian Roastery
          </p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  supabaseConfigured ? "bg-sage" : "bg-brass"
                }`}
              />
              {supabaseConfigured ? "Realtime Sync Connected" : "Local Preview Mode"}
            </span>
            <span>
              100 Feet Road, Indiranagar, Bengaluru · Open 7:30 AM – 10:30 PM IST
            </span>
          </div>
        </div>
      </footer>

      <CartDrawer pastryItem={pastryItem} />
    </div>
  );
}
