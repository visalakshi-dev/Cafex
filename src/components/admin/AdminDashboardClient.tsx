"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  BellOff,
  CalendarCheck,
  ChefHat,
  Coffee,
  Disc3,
  ExternalLink,
  LogOut,
  Power,
  QrCode,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import { formatINR, type SelectedModifier } from "@/lib/pricing";
import type { CafeConfigData, CafeMenuItem } from "@/lib/catalog";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface KdsOrderItem {
  id: string;
  item_name: string;
  quantity: number;
  selected_modifiers: SelectedModifier[];
  unit_price_paise: number;
}

export interface KdsOrder {
  id: string;
  order_code: string;
  order_mode: "dine_in" | "pickup" | "delivery";
  table_number: number | null;
  pickup_slot: string | null;
  customer_name: string;
  customer_phone: string;
  total_paise: number;
  payment_status: "pending" | "paid" | "failed";
  kitchen_status: "queued" | "preparing" | "ready" | "completed";
  created_at: string;
  order_items?: KdsOrderItem[];
}

export interface AdminReservation {
  id: string;
  customer_name: string;
  customer_phone: string;
  guests: number;
  reservation_date: string;
  time_slot: string;
  status: "confirmed" | "seated" | "cancelled";
  table_number?: number;
  zone_label?: string;
}

interface AdminDashboardClientProps {
  staffEmail: string;
  initialOrders: KdsOrder[];
  initialMenuItems: CafeMenuItem[];
  initialReservations: AdminReservation[];
  initialConfig: CafeConfigData;
}

function playBellChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(880, now, 0.35);
    playTone(1174.66, now + 0.14, 0.5);
    window.setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Ignore audio context autoplay errors
  }
}

export default function AdminDashboardClient({
  staffEmail,
  initialOrders,
  initialMenuItems,
  initialReservations,
  initialConfig,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<KdsOrder[]>(initialOrders);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>(initialMenuItems);
  const [reservations, setReservations] =
    useState<AdminReservation[]>(initialReservations);

  const [isOpen, setIsOpen] = useState(initialConfig.isOpen);
  const [chalkboardTitle, setChalkboardTitle] = useState(
    initialConfig.chalkboardTitle
  );
  const [chalkboardSubtitle, setChalkboardSubtitle] = useState(
    initialConfig.chalkboardSubtitle
  );
  const [nowPlayingTrack, setNowPlayingTrack] = useState(
    initialConfig.nowPlayingTrack
  );
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [cmsSavedMsg, setCmsSavedMsg] = useState<string | null>(null);
  const [copiedTable, setCopiedTable] = useState<number | null>(null);

  const copyTableUrl = (tableNum: number) => {
    const url = `${window.location.origin}/?table=${tableNum}`;
    void navigator.clipboard.writeText(url);
    setCopiedTable(tableNum);
    window.setTimeout(() => setCopiedTable(null), 1800);
  };

  const fetchOrderWithItems = useCallback(async (orderId: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .maybeSingle();
    return data as KdsOrder | null;
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("kds-admin-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        async (payload) => {
          const next = payload.new as KdsOrder | undefined;
          if (!next?.id) return;

          if (payload.eventType === "INSERT") {
            const full = (await fetchOrderWithItems(next.id)) ?? next;
            setOrders((prev) => [full, ...prev.filter((o) => o.id !== full.id)]);
            if (chimeEnabled && full.payment_status === "paid") {
              playBellChime();
            }
          } else if (payload.eventType === "UPDATE") {
            const full = (await fetchOrderWithItems(next.id)) ?? next;
            setOrders((prev) => {
              const prevMatch = prev.find((o) => o.id === next.id);
              if (
                chimeEnabled &&
                prevMatch?.payment_status !== "paid" &&
                next.payment_status === "paid"
              ) {
                playBellChime();
              }
              const exists = prev.some((o) => o.id === next.id);
              return exists
                ? prev.map((o) => (o.id === next.id ? { ...o, ...full } : o))
                : [full, ...prev];
            });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [chimeEnabled, fetchOrderWithItems]);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  const advanceOrder = async (
    orderId: string,
    kitchenStatus: KdsOrder["kitchen_status"]
  ) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, kitchen_status: kitchenStatus } : o))
    );
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, kitchenStatus }),
    });
  };

  const toggleMenuItemStock = async (item: CafeMenuItem) => {
    const nextStock = !item.inStock;
    setMenuItems((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, inStock: nextStock } : m))
    );
    await fetch("/api/admin/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menuItemId: item.id, inStock: nextStock }),
    });
  };

  const updateReservationStatus = async (
    reservationId: string,
    status: AdminReservation["status"]
  ) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, status } : r))
    );
    await fetch("/api/admin/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservationId, status }),
    });
  };

  const saveConfigCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setCmsSavedMsg(null);
    const res = await fetch("/api/admin/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isOpen,
        chalkboardTitle,
        chalkboardSubtitle,
        nowPlayingTrack,
      }),
    });
    if (res.ok) {
      setCmsSavedMsg("Pushed live to 3D storefront!");
      window.setTimeout(() => setCmsSavedMsg(null), 3000);
    }
  };

  const activeOrders = orders.filter((o) => o.kitchen_status !== "completed");

  return (
    <div className="min-h-screen bg-oat-cream text-espresso">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 border-b border-warm-border bg-espresso px-4 py-3.5 text-oat-cream sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brass text-espresso">
              <ChefHat className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-editorial text-2xl leading-none">
                Espresso Bar KDS &amp; CMS
              </h1>
              <p className="text-[11px] text-oat-cream/65">{staffEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const next = !chimeEnabled;
                setChimeEnabled(next);
                if (next) playBellChime();
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                chimeEnabled
                  ? "border-brass bg-brass/20 text-brass"
                  : "border-oat-cream/20 text-oat-cream/70"
              }`}
            >
              {chimeEnabled ? (
                <Bell className="h-3.5 w-3.5" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
              <span>{chimeEnabled ? "Chime On" : "Muted"}</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-oat-cream/25 px-3.5 py-1.5 text-xs font-semibold text-oat-cream hover:bg-oat-cream/10"
            >
              <span>3D Storefront</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full bg-oat-cream/10 px-3.5 py-1.5 text-xs font-semibold text-oat-cream hover:bg-terracotta"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-8">
        {/* 1. LIVE KDS ORDER BOARD */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-brass-dark" />
              <h2 className="font-editorial text-3xl text-espresso">
                Incoming Barista Queue ({activeOrders.length})
              </h2>
            </div>
          </div>

          {activeOrders.length === 0 ? (
            <div className="rounded-3xl border border-warm-border bg-surface p-10 text-center text-sm text-muted-ink">
              All orders cleared. Waiting for new UPI / Card orders…
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-3xl border border-warm-border bg-surface p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-editorial text-2xl text-espresso font-tabular">
                          {order.order_code}
                        </span>
                        <p className="text-xs font-semibold text-brass-dark">
                          {order.order_mode === "dine_in"
                            ? `Dine-In · Table #${order.table_number ?? 1}`
                            : order.order_mode === "pickup"
                              ? `Pickup · ${order.pickup_slot ?? "ASAP"}`
                              : "Delivery"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                          order.payment_status === "paid"
                            ? "bg-sage/15 text-sage"
                            : "bg-brass/20 text-brass-dark"
                        }`}
                      >
                        {order.payment_status}
                      </span>
                    </div>

                    <div className="text-xs text-muted-ink">
                      {order.customer_name} ·{" "}
                      <span className="font-tabular">{order.customer_phone}</span>
                    </div>

                    <ul className="space-y-1.5 border-y border-warm-border py-3 text-xs">
                      {(order.order_items ?? []).map((li) => (
                        <li key={li.id}>
                          <span className="font-semibold text-espresso">
                            {li.quantity}× {li.item_name}
                          </span>
                          {Array.isArray(li.selected_modifiers) &&
                            li.selected_modifiers.length > 0 && (
                              <span className="block text-[11px] text-muted-ink">
                                {li.selected_modifiers
                                  .map((m) => m.label)
                                  .join(" · ")}
                              </span>
                            )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-tabular">
                      <span className="text-muted-ink">Total</span>
                      <span className="font-bold text-espresso">
                        {formatINR(order.total_paise)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => advanceOrder(order.id, "preparing")}
                        className={`rounded-xl py-2 text-[11px] font-semibold transition-all ${
                          order.kitchen_status === "preparing"
                            ? "bg-brass text-espresso"
                            : "bg-surface-alt text-espresso hover:bg-brass/30"
                        }`}
                      >
                        Preparing
                      </button>
                      <button
                        type="button"
                        onClick={() => advanceOrder(order.id, "ready")}
                        className={`rounded-xl py-2 text-[11px] font-semibold transition-all ${
                          order.kitchen_status === "ready"
                            ? "bg-sage text-oat-cream"
                            : "bg-surface-alt text-espresso hover:bg-sage/25"
                        }`}
                      >
                        Ready
                      </button>
                      <button
                        type="button"
                        onClick={() => advanceOrder(order.id, "completed")}
                        className="rounded-xl bg-espresso py-2 text-[11px] font-semibold text-oat-cream hover:bg-espresso/85"
                      >
                        Complete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. STOCK TOGGLES + LIVE CHALKBOARD CMS */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* 1-Tap Menu Stock */}
          <section className="lg:col-span-6 rounded-3xl border border-warm-border bg-surface p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-brass-dark" />
              <h2 className="font-editorial text-2xl text-espresso">
                1-Tap Menu Stock Sync
              </h2>
            </div>
            <p className="text-xs text-muted-ink">
              Toggling Sold Out immediately updates customer browsers and frosts
              3D displays in real time.
            </p>

            <div className="divide-y divide-warm-border">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-espresso">
                      {item.name}
                    </p>
                    <p className="text-xs text-muted-ink font-tabular">
                      {item.category} · {formatINR(item.basePricePaise)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMenuItemStock(item)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      item.inStock
                        ? "bg-sage/15 text-sage hover:bg-sage/25"
                        : "bg-terracotta/15 text-terracotta hover:bg-terracotta/25"
                    }`}
                  >
                    {item.inStock ? "In Stock" : "Sold Out"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Live Chalkboard & Now Playing CMS */}
          <section className="lg:col-span-6 rounded-3xl border border-warm-border bg-surface p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Disc3 className="h-4 w-4 text-brass-dark" />
                <h2 className="font-editorial text-2xl text-espresso">
                  Live Chalkboard &amp; Turntable CMS
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  isOpen
                    ? "bg-sage text-oat-cream"
                    : "bg-terracotta text-oat-cream"
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{isOpen ? "Cafe Open" : "Cafe Closed"}</span>
              </button>
            </div>

            <form onSubmit={saveConfigCms} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-ink">
                  Chalkboard Heading
                </label>
                <input
                  type="text"
                  value={chalkboardTitle}
                  onChange={(e) => setChalkboardTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2 text-sm text-espresso"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-ink">
                  Daily Pour Feature
                </label>
                <input
                  type="text"
                  value={chalkboardSubtitle}
                  onChange={(e) => setChalkboardSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2 text-sm text-espresso"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-ink">
                  Now Playing Vinyl Track
                </label>
                <input
                  type="text"
                  value={nowPlayingTrack}
                  onChange={(e) => setNowPlayingTrack(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2 text-sm text-espresso"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-medium text-sage">
                  {cmsSavedMsg ?? ""}
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-oat-cream hover:bg-brass-dark"
                >
                  <Save className="h-3.5 w-3.5 text-brass" />
                  <span>Push Live to 3D Cafe</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* 3. TABLE RESERVATION MANAGER */}
        <section className="rounded-3xl border border-warm-border bg-surface p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-brass-dark" />
            <h2 className="font-editorial text-2xl text-espresso">
              Table Reservations
            </h2>
          </div>

          {reservations.length === 0 ? (
            <p className="text-sm text-muted-ink">
              No table reservations booked yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-warm-border text-muted-ink uppercase">
                  <tr>
                    <th className="py-2.5 pr-4">Date &amp; Slot</th>
                    <th className="py-2.5 pr-4">Table</th>
                    <th className="py-2.5 pr-4">Guest</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warm-border">
                  {reservations.map((res) => (
                    <tr key={res.id}>
                      <td className="py-3 pr-4 font-medium font-tabular">
                        {res.reservation_date} · {res.time_slot}
                      </td>
                      <td className="py-3 pr-4">
                        Table #{res.table_number ?? "?"} ({res.zone_label ?? "Floor"}) ·{" "}
                        {res.guests}p
                      </td>
                      <td className="py-3 pr-4 font-tabular">
                        {res.customer_name} ({res.customer_phone})
                      </td>
                      <td className="py-3 pr-4 capitalize font-semibold">
                        {res.status}
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "seated")}
                          className="rounded-full bg-sage/15 px-3 py-1 font-semibold text-sage hover:bg-sage/25"
                        >
                          Seat
                        </button>
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "cancelled")}
                          className="rounded-full bg-terracotta/15 px-3 py-1 font-semibold text-terracotta hover:bg-terracotta/25"
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 4. PHYSICAL TABLE QR LINKS */}
        <section className="rounded-3xl border border-warm-border bg-surface p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-brass-dark" />
            <h2 className="font-editorial text-2xl text-espresso">
              Dine-In Table QR URLs
            </h2>
          </div>
          <p className="text-xs text-muted-ink">
            Print these URLs onto brass or walnut table tents. Scanning locks
            customer orders directly into Dine-In mode for that table.
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <div
                key={num}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-warm-border bg-oat-cream/55 p-3.5"
              >
                <div>
                  <p className="text-xs font-bold text-espresso font-tabular">
                    Table #{num}
                  </p>
                  <p className="text-[11px] text-muted-ink font-mono">
                    /?table={num}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyTableUrl(num)}
                    className="flex-1 rounded-full bg-espresso px-2.5 py-1 text-[11px] font-semibold text-oat-cream hover:bg-brass-dark"
                  >
                    {copiedTable === num ? "Copied!" : "Copy URL"}
                  </button>
                  <Link
                    href={`/?table=${num}`}
                    target="_blank"
                    className="rounded-full border border-warm-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-espresso hover:border-brass"
                  >
                    Test
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
