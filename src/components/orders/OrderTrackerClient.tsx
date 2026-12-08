"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  PackageCheck,
} from "lucide-react";
import { formatINR, type SelectedModifier } from "@/lib/pricing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface OrderItemRecord {
  id: string;
  item_name: string;
  quantity: number;
  selected_modifiers: SelectedModifier[];
  unit_price_paise: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  order_mode: "dine_in" | "pickup" | "delivery";
  table_number: number | null;
  pickup_slot: string | null;
  customer_name: string;
  customer_phone: string;
  subtotal_paise: number;
  tax_paise: number;
  total_paise: number;
  payment_status: "pending" | "paid" | "failed";
  kitchen_status: "queued" | "preparing" | "ready" | "completed";
  created_at: string;
}

const STEPS: Array<{
  key: OrderRecord["kitchen_status"];
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "queued",
    label: "Queued",
    sublabel: "Ticket sent to espresso bar",
    icon: Clock,
  },
  {
    key: "preparing",
    label: "Preparing",
    sublabel: "Barista pulling shots & steaming",
    icon: Flame,
  },
  {
    key: "ready",
    label: "Ready",
    sublabel: "Waiting warm at the pickup counter",
    icon: Coffee,
  },
  {
    key: "completed",
    label: "Completed",
    sublabel: "Served & loyalty stamp credited",
    icon: PackageCheck,
  },
];

export default function OrderTrackerClient({
  initialOrder,
  items,
}: {
  initialOrder: OrderRecord;
  items: OrderItemRecord[];
}) {
  const [order, setOrder] = useState<OrderRecord>(initialOrder);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`order-tracker-${order.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${order.id}`,
        },
        (payload) => {
          const next = payload.new as Partial<OrderRecord>;
          setOrder((prev) => ({ ...prev, ...next }));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [order.id]);

  const activeStepIndex = STEPS.findIndex(
    (s) => s.key === order.kitchen_status
  );

  return (
    <div className="min-h-screen bg-oat-cream text-espresso px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-ink hover:text-espresso"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Kala &amp; Crema Showcase</span>
        </Link>

        {/* Order Header Card */}
        <div className="rounded-3xl border border-warm-border bg-surface p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
                Live Barista Tracker
              </span>
              <h1 className="mt-1 font-editorial text-4xl text-espresso font-tabular">
                Order {order.order_code}
              </h1>
              <p className="mt-1 text-xs text-muted-ink">
                {order.customer_name} ·{" "}
                {order.order_mode === "dine_in"
                  ? `Dine-In · Table #${order.table_number ?? 1}`
                  : order.order_mode === "pickup"
                    ? `Pickup · ${order.pickup_slot ?? "In 15 mins"}`
                    : "Local Delivery"}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                order.payment_status === "paid"
                  ? "bg-sage/15 text-sage"
                  : order.payment_status === "failed"
                    ? "bg-terracotta/15 text-terracotta"
                    : "bg-brass/20 text-brass-dark"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {order.payment_status === "paid"
                  ? "Paid"
                  : order.payment_status === "failed"
                    ? "Payment Failed"
                    : "Payment Confirming…"}
              </span>
            </span>
          </div>

          {/* 4-Step Kitchen Progress Stepper */}
          <div className="grid gap-3 pt-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isDone = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;

              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-4 rounded-2xl border p-4 transition-all ${
                    isCurrent
                      ? "border-brass bg-surface-alt/70 shadow-2xs"
                      : isDone
                        ? "border-sage/30 bg-sage/10"
                        : "border-warm-border bg-oat-cream/40 opacity-60"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      isCurrent
                        ? "bg-espresso text-brass"
                        : isDone
                          ? "bg-sage text-oat-cream"
                          : "bg-surface-alt text-muted-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-espresso">
                      {step.label}
                    </p>
                    <p className="text-xs text-muted-ink">{step.sublabel}</p>
                  </div>
                  {isCurrent && (
                    <span className="h-2.5 w-2.5 rounded-full bg-brass animate-pulse" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Itemized Receipt */}
        <div className="rounded-3xl border border-warm-border bg-surface p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="font-editorial text-2xl text-espresso">
            Order Summary
          </h2>

          <div className="divide-y divide-warm-border">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-espresso">
                    {item.quantity}× {item.item_name}
                  </p>
                  {Array.isArray(item.selected_modifiers) &&
                    item.selected_modifiers.length > 0 && (
                      <p className="text-xs text-muted-ink">
                        {item.selected_modifiers
                          .map((m) => m.label)
                          .join(" · ")}
                      </p>
                    )}
                </div>
                <span className="font-semibold text-espresso font-tabular">
                  {formatINR(item.unit_price_paise * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-warm-border pt-4 text-xs text-muted-ink font-tabular">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-espresso">
                {formatINR(order.subtotal_paise)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span className="text-espresso">{formatINR(order.tax_paise)}</span>
            </div>
            <div className="flex justify-between pt-2 text-sm font-bold text-espresso">
              <span>Total Paid</span>
              <span>{formatINR(order.total_paise)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
