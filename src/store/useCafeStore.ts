"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SelectedModifier } from "@/lib/pricing";

export type OrderMode = "dine_in" | "pickup" | "delivery";
export type DrinkTemperature = "hot" | "iced";
export type DrinkSize = "regular" | "large";
export type PedestalProductKey = "coffee" | "pastry";

export interface CartItem {
  cartKey: string; // menuItemId + sorted modifiers hash
  menuItemId: string;
  slug: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
  selectedModifiers: SelectedModifier[];
}

interface CafeState {
  orderMode: OrderMode;
  tableNumber: number | null;
  pickupSlot: string | null;
  cart: CartItem[];
  isCartOpen: boolean;
  isAmbiencePlaying: boolean;

  // Live 3D Customizer state
  activeProductKey: PedestalProductKey;
  activeTemperature: DrinkTemperature;
  activeSize: DrinkSize;
  selectedGrind: string;

  // Actions
  setDineInTable: (tableNum: number) => void;
  parseTableFromQuery: (search: string | URLSearchParams) => number | null;
  setOrderMode: (mode: OrderMode) => void;
  setPickupSlot: (slot: string | null) => void;
  setActiveProductKey: (key: PedestalProductKey) => void;
  set3DDrinkPreview: (temp: DrinkTemperature, size: DrinkSize) => void;
  setSelectedGrind: (grind: string) => void;
  toggleAmbience: (playing?: boolean) => void;
  addToCart: (item: Omit<CartItem, "cartKey">) => void;
  updateQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  toggleCart: (open?: boolean) => void;
}

export function buildCartKey(menuItemId: string, modifiers: SelectedModifier[]): string {
  const modHash = [...modifiers]
    .map((m) => `${m.group}:${m.label}`)
    .sort()
    .join("|");
  return `${menuItemId}__${modHash}`;
}

export function parseTableNumberParam(search: string | URLSearchParams): number | null {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const raw = params.get("table");
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 99) return null;
  return parsed;
}

export const useCafeStore = create<CafeState>()(
  persist(
    (set) => ({
      orderMode: "pickup",
      tableNumber: null,
      pickupSlot: "In 15 mins",
      cart: [],
      isCartOpen: false,
      isAmbiencePlaying: false,

      activeProductKey: "coffee",
      activeTemperature: "hot",
      activeSize: "regular",
      selectedGrind: "Whole Bean",

      setDineInTable: (tableNum) => {
        if (!Number.isInteger(tableNum) || tableNum < 1) return;
        set({ orderMode: "dine_in", tableNumber: tableNum });
      },

      parseTableFromQuery: (search) => {
        const tableNum = parseTableNumberParam(search);
        if (tableNum !== null) {
          set({ orderMode: "dine_in", tableNumber: tableNum });
        }
        return tableNum;
      },

      setOrderMode: (mode) =>
        set((state) => ({
          orderMode: mode,
          tableNumber: mode === "dine_in" ? state.tableNumber ?? 1 : null,
        })),

      setPickupSlot: (slot) => set({ pickupSlot: slot }),

      setActiveProductKey: (activeProductKey) => set({ activeProductKey }),

      set3DDrinkPreview: (activeTemperature, activeSize) =>
        set({ activeTemperature, activeSize }),

      setSelectedGrind: (selectedGrind) => set({ selectedGrind }),

      toggleAmbience: (playing) =>
        set((state) => ({
          isAmbiencePlaying: playing ?? !state.isAmbiencePlaying,
        })),

      addToCart: (newItem) =>
        set((state) => {
          const cartKey = buildCartKey(newItem.menuItemId, newItem.selectedModifiers);
          const existing = state.cart.find((i) => i.cartKey === cartKey);

          if (existing) {
            return {
              isCartOpen: true,
              cart: state.cart.map((i) =>
                i.cartKey === cartKey
                  ? { ...i, quantity: i.quantity + Math.max(1, newItem.quantity) }
                  : i
              ),
            };
          }

          return {
            isCartOpen: true,
            cart: [
              ...state.cart,
              {
                ...newItem,
                quantity: Math.max(1, newItem.quantity),
                cartKey,
              },
            ],
          };
        }),

      updateQty: (cartKey, delta) =>
        set((state) => ({
          cart: state.cart
            .map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i))
            .filter((i) => i.quantity > 0),
        })),

      removeFromCart: (cartKey) =>
        set((state) => ({
          cart: state.cart.filter((i) => i.cartKey !== cartKey),
        })),

      clearCart: () => set({ cart: [] }),

      toggleCart: (open) =>
        set((state) => ({ isCartOpen: open ?? !state.isCartOpen })),
    }),
    {
      name: "artisan-cafe-cart",
      partialize: (state) => ({
        orderMode: state.orderMode,
        tableNumber: state.tableNumber,
        pickupSlot: state.pickupSlot,
        cart: state.cart,
      }),
    }
  )
);

const emptySubscribe = () => () => {};

/**
 * Hydration helper so SSR HTML matches initial client render cleanly before Zustand localStorage restores.
 */
export function useCafeHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
