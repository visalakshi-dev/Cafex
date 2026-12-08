"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { computeOrderTotalsPaise, formatINR } from "@/lib/pricing";
import {
  useCafeHydrated,
  useCafeStore,
  type OrderMode,
} from "@/store/useCafeStore";
import { DEFAULT_MENU_ITEMS, type CafeMenuItem } from "@/lib/catalog";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (err: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const ORDER_MODES: { value: OrderMode; label: string }[] = [
  { value: "dine_in", label: "Dine-In" },
  { value: "pickup", label: "Pickup" },
  { value: "delivery", label: "Delivery" },
];

const PICKUP_SLOTS = ["In 15 mins", "In 30 mins", "5:00 PM", "6:30 PM"];

interface CartDrawerProps {
  pastryItem?: CafeMenuItem;
}

export default function CartDrawer({ pastryItem: propPastry }: CartDrawerProps) {
  const router = useRouter();
  const hydrated = useCafeHydrated();
  const isCartOpen = useCafeStore((s) => s.isCartOpen);
  const toggleCart = useCafeStore((s) => s.toggleCart);
  const cart = useCafeStore((s) => s.cart);
  const orderMode = useCafeStore((s) => s.orderMode);
  const tableNumber = useCafeStore((s) => s.tableNumber);
  const pickupSlot = useCafeStore((s) => s.pickupSlot);
  const setOrderMode = useCafeStore((s) => s.setOrderMode);
  const setDineInTable = useCafeStore((s) => s.setDineInTable);
  const setPickupSlot = useCafeStore((s) => s.setPickupSlot);
  const updateQty = useCafeStore((s) => s.updateQty);
  const removeFromCart = useCafeStore((s) => s.removeFromCart);
  const addToCart = useCafeStore((s) => s.addToCart);
  const clearCart = useCafeStore((s) => s.clearCart);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [pincode, setPincode] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  if (!hydrated || !isCartOpen) {
    return null;
  }

  const { subtotalPaise, taxPaise, totalPaise } = computeOrderTotalsPaise(cart);
  const pastryItem =
    propPastry ?? DEFAULT_MENU_ITEMS.find((m) => m.category === "pastry");
  const hasPastryInCart = cart.some((c) => c.slug === pastryItem?.slug);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setCheckoutError(null);
    setIsPaying(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            selectedModifiers: item.selectedModifiers,
          })),
          orderMode,
          tableNumber: orderMode === "dine_in" ? tableNumber ?? 1 : null,
          pickupSlot: orderMode === "pickup" ? pickupSlot ?? "In 15 mins" : null,
          deliveryAddress:
            orderMode === "delivery"
              ? { line1: addressLine1, pincode }
              : null,
          customerName,
          customerPhone,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderId?: string;
        orderCode?: string;
        razorpayOrderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
      };

      if (!res.ok || !data.razorpayOrderId || !data.orderId || !data.keyId) {
        setCheckoutError(data.error ?? "Unable to start checkout.");
        setIsPaying(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setCheckoutError(
          "Razorpay SDK failed to load. Check your network connection."
        );
        setIsPaying(false);
        return;
      }

      const targetOrderId = data.orderId;

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount ?? totalPaise,
        currency: data.currency ?? "INR",
        name: "Kala & Crema",
        description: `Order ${data.orderCode ?? ""}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: customerName,
          contact: customerPhone,
        },
        theme: {
          color: "#1C1714",
        },
        handler: async (paymentRes) => {
          try {
            await fetch("/api/checkout/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(paymentRes),
            });
          } finally {
            clearCart();
            toggleCart(false);
            setIsPaying(false);
            router.push(`/orders/${targetOrderId}`);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
          },
        },
      });

      rzp.on("payment.failed", (resp) => {
        setCheckoutError(
          resp.error?.description ?? "Payment did not complete. Please retry."
        );
        setIsPaying(false);
      });

      rzp.open();
    } catch {
      setCheckoutError("Unexpected network error during checkout.");
      setIsPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-espresso/45 backdrop-blur-xs"
        onClick={() => toggleCart(false)}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-oat-cream shadow-2xl border-l border-warm-border">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-warm-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-brass-dark" />
            <h2 className="font-editorial text-2xl text-espresso">Your Order</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleCart(false)}
            aria-label="Close order drawer"
            className="rounded-full p-1.5 text-muted-ink hover:bg-surface-alt hover:text-espresso transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Order Mode Selector */}
        <div className="border-b border-warm-border bg-surface-alt/50 px-6 py-3.5">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-oat-cream p-1 border border-warm-border">
            {ORDER_MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setOrderMode(m.value)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  orderMode === m.value
                    ? "bg-espresso text-oat-cream shadow-xs"
                    : "text-muted-ink hover:text-espresso"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {orderMode === "dine_in" && (
            <div className="mt-2.5 flex items-center justify-between text-xs text-muted-ink font-tabular">
              <span>Serving Table Number</span>
              <select
                value={tableNumber ?? 1}
                onChange={(e) => setDineInTable(Number(e.target.value))}
                className="rounded-lg border border-warm-border bg-surface px-2.5 py-1 text-xs font-semibold text-espresso"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    Table #{n}
                  </option>
                ))}
              </select>
            </div>
          )}

          {orderMode === "pickup" && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PICKUP_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPickupSlot(slot)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                    pickupSlot === slot
                      ? "border-brass bg-brass/20 text-brass-dark"
                      : "border-warm-border bg-surface text-muted-ink"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cart Items + Smart Upsell */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt text-brass-dark">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <p className="font-editorial text-2xl text-espresso">
                Your bag is resting
              </p>
              <p className="mt-1 max-w-xs text-sm text-muted-ink">
                Explore our signature pour or customize a warm ceramic cup to
                start an order.
              </p>
            </div>
          ) : (
            <>
              {cart.map((item) => (
                <div
                  key={item.cartKey}
                  className="rounded-2xl border border-warm-border bg-surface p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-espresso">
                        {item.name}
                      </h3>
                      {item.selectedModifiers.length > 0 && (
                        <p className="mt-1 text-xs text-muted-ink">
                          {item.selectedModifiers.map((m) => m.label).join(" · ")}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      aria-label={`Remove ${item.name}`}
                      className="text-muted-ink hover:text-terracotta transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 rounded-full border border-warm-border bg-oat-cream px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.cartKey, -1)}
                        aria-label="Decrease quantity"
                        className="rounded-full p-1 text-espresso hover:bg-surface-alt"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-4 text-center text-xs font-semibold font-tabular">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.cartKey, 1)}
                        aria-label="Increase quantity"
                        className="rounded-full p-1 text-espresso hover:bg-surface-alt"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-espresso font-tabular">
                      {formatINR(item.unitPricePaise * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}

              {/* Smart Pastry Upsell */}
              {pastryItem && pastryItem.inStock && !hasPastryInCart && (
                <div className="rounded-2xl border border-brass/40 bg-brass/10 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-brass-dark">
                        <Sparkles className="h-3 w-3" /> Pair With Your Pour
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-espresso">
                        {pastryItem.name}
                      </p>
                      <p className="text-xs text-muted-ink font-tabular">
                        Fresh from the 7 AM oven ·{" "}
                        {formatINR(pastryItem.basePricePaise)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addToCart({
                          menuItemId: pastryItem.id,
                          slug: pastryItem.slug,
                          name: pastryItem.name,
                          quantity: 1,
                          unitPricePaise: pastryItem.basePricePaise,
                          selectedModifiers: [
                            { group: "Serve", label: "Warmed", delta: 0 },
                          ],
                        })
                      }
                      className="shrink-0 rounded-full bg-espresso px-3.5 py-1.5 text-xs font-semibold text-oat-cream hover:bg-espresso/90"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Customer Details & Razorpay Checkout Footer */}
        {cart.length > 0 && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-warm-border bg-surface px-6 py-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Your Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="rounded-xl border border-warm-border bg-oat-cream/40 px-3 py-2 text-xs text-espresso placeholder:text-muted-ink/70"
              />
              <input
                type="tel"
                required
                placeholder="Phone (+91)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="rounded-xl border border-warm-border bg-oat-cream/40 px-3 py-2 text-xs text-espresso placeholder:text-muted-ink/70 font-tabular"
              />
              {orderMode === "delivery" && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Street Address / Flat"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="col-span-2 rounded-xl border border-warm-border bg-oat-cream/40 px-3 py-2 text-xs text-espresso placeholder:text-muted-ink/70"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru PIN Code"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="col-span-2 rounded-xl border border-warm-border bg-oat-cream/40 px-3 py-2 text-xs text-espresso placeholder:text-muted-ink/70 font-tabular"
                  />
                </>
              )}
            </div>

            {checkoutError && (
              <div className="flex items-start gap-2 rounded-xl border border-terracotta/40 bg-terracotta/10 p-2.5 text-xs text-terracotta">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{checkoutError}</span>
              </div>
            )}

            <div className="space-y-1 text-xs text-muted-ink font-tabular pt-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-espresso font-medium">
                  {formatINR(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span className="text-espresso font-medium">
                  {formatINR(taxPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-warm-border pt-2 text-sm font-bold text-espresso">
                <span>Total (INR)</span>
                <span>{formatINR(totalPaise)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPaying}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-5 py-3 text-sm font-semibold text-oat-cream transition-all hover:bg-brass-dark disabled:opacity-50 font-tabular"
            >
              {isPaying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Opening Razorpay…</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-brass" />
                  <span>Pay {formatINR(totalPaise)} via UPI / Card</span>
                </>
              )}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
