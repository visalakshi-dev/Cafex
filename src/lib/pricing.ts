/**
 * Shared INR paise pricing helpers.
 * All monetary amounts are integers in paise (e.g., ₹260 = 26000).
 */

export const GST_RATE = 0.05; // 5% India F&B GST

export interface SelectedModifier {
  group: string;
  label: string;
  delta: number; // integer paise
}

export interface ModifierOption {
  label: string;
  delta: number; // integer paise
}

export interface ModifierGroup {
  group: string;
  options: ModifierOption[];
}

export function formatINR(paise: number, options?: { showPaise?: boolean }): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safePaise / 100;
  const showDecimals = options?.showPaise ?? safePaise % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

export function computeUnitPricePaise(
  basePricePaise: number,
  selectedModifiers: SelectedModifier[]
): number {
  const modifierSum = selectedModifiers.reduce(
    (sum, mod) => sum + (Number.isInteger(mod.delta) ? mod.delta : Math.round(mod.delta)),
    0
  );
  return Math.max(0, Math.round(basePricePaise) + modifierSum);
}

export function computeOrderTotalsPaise(
  items: Array<{ unitPricePaise: number; quantity: number }>
): {
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
} {
  const subtotalPaise = items.reduce(
    (sum, item) => sum + Math.round(item.unitPricePaise) * Math.max(0, Math.floor(item.quantity)),
    0
  );
  const taxPaise = Math.round(subtotalPaise * GST_RATE);
  const totalPaise = subtotalPaise + taxPaise;

  return { subtotalPaise, taxPaise, totalPaise };
}
