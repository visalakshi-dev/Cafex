import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  computeOrderTotalsPaise,
  computeUnitPricePaise,
  type ModifierGroup,
  type SelectedModifier,
} from "@/lib/pricing";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      items,
      orderMode,
      tableNumber,
      pickupSlot,
      deliveryAddress,
      customerName,
      customerPhone,
    } = body as {
      items?: Array<{
        menuItemId: string;
        quantity: number;
        selectedModifiers?: SelectedModifier[];
      }>;
      orderMode?: "dine_in" | "pickup" | "delivery";
      tableNumber?: number | null;
      pickupSlot?: string | null;
      deliveryAddress?: {
        line1?: string;
        landmark?: string;
        pincode?: string;
      } | null;
      customerName?: string;
      customerPhone?: string;
    };

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    }
    if (!orderMode || !["dine_in", "pickup", "delivery"].includes(orderMode)) {
      return NextResponse.json({ error: "Invalid order mode." }, { status: 400 });
    }
    if (!customerName || customerName.trim().length < 2) {
      return NextResponse.json(
        { error: "Please enter your name." },
        { status: 400 }
      );
    }

    const phone = normalizePhone(customerPhone ?? "");
    if (phone.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian phone number." },
        { status: 400 }
      );
    }

    if (orderMode === "dine_in" && (!tableNumber || tableNumber < 1)) {
      return NextResponse.json(
        { error: "Please select a valid dine-in table number." },
        { status: 400 }
      );
    }

    if (
      orderMode === "delivery" &&
      (!deliveryAddress?.line1?.trim() || !deliveryAddress?.pincode?.trim())
    ) {
      return NextResponse.json(
        { error: "Please enter delivery street address and PIN code." },
        { status: 400 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!supabaseAdmin || !razorpayKeyId || !razorpayKeySecret) {
      return NextResponse.json(
        {
          error:
            "Payment gateway or database is not configured. Set Supabase and Razorpay keys in .env.local.",
        },
        { status: 503 }
      );
    }

    // 1. Fetch authoritative menu prices & stock from Supabase (NEVER trust client prices)
    const uniqueIds = Array.from(new Set(items.map((i) => i.menuItemId)));
    const { data: dbItems, error: menuErr } = await supabaseAdmin
      .from("menu_items")
      .select("id, name, base_price_paise, in_stock, modifiers")
      .in("id", uniqueIds);

    if (menuErr || !dbItems) {
      return NextResponse.json(
        { error: "Unable to verify menu catalog." },
        { status: 500 }
      );
    }

    const verifiedLineItems = items.map((reqItem) => {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        throw new Error("Invalid item quantity.");
      }

      const dbItem = dbItems.find((d) => d.id === reqItem.menuItemId);
      if (!dbItem) {
        throw new Error("An item in your bag is no longer on the menu.");
      }
      if (!dbItem.in_stock) {
        throw new Error(`${dbItem.name} just sold out. Please remove it from your bag.`);
      }

      // Match modifiers strictly against authoritative DB modifier JSON
      const dbGroups = (dbItem.modifiers ?? []) as ModifierGroup[];
      const verifiedMods: SelectedModifier[] = [];

      for (const sel of reqItem.selectedModifiers ?? []) {
        const group = dbGroups.find((g) => g.group === sel.group);
        const opt = group?.options?.find((o) => o.label === sel.label);
        if (opt) {
          verifiedMods.push({
            group: group!.group,
            label: opt.label,
            delta: opt.delta,
          });
        }
      }

      const unitPricePaise = computeUnitPricePaise(
        dbItem.base_price_paise,
        verifiedMods
      );

      return {
        menu_item_id: dbItem.id as string,
        item_name: dbItem.name as string,
        quantity: qty,
        selected_modifiers: verifiedMods,
        unit_price_paise: unitPricePaise,
      };
    });

    const { subtotalPaise, taxPaise, totalPaise } = computeOrderTotalsPaise(
      verifiedLineItems.map((li) => ({
        unitPricePaise: li.unit_price_paise,
        quantity: li.quantity,
      }))
    );

    if (totalPaise < 100) {
      return NextResponse.json(
        { error: "Order total must be at least ₹1." },
        { status: 400 }
      );
    }

    const orderCode = `ART-${crypto.randomInt(1000, 9999)}`;

    // 2. Create Razorpay Order in INR paise
    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: totalPaise,
      currency: "INR",
      receipt: orderCode,
      notes: {
        order_code: orderCode,
        order_mode: orderMode,
      },
    });

    // 3. Persist pending order & line items in Supabase
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        order_code: orderCode,
        order_mode: orderMode,
        table_number: orderMode === "dine_in" ? tableNumber : null,
        pickup_slot: orderMode === "pickup" ? pickupSlot ?? "In 15 mins" : null,
        delivery_address: orderMode === "delivery" ? deliveryAddress : null,
        customer_name: customerName.trim(),
        customer_phone: phone,
        subtotal_paise: subtotalPaise,
        tax_paise: taxPaise,
        total_paise: totalPaise,
        razorpay_order_id: rzpOrder.id,
        payment_status: "pending",
        kitchen_status: "queued",
      })
      .select()
      .single();

    if (orderErr || !order) {
      throw new Error(orderErr?.message ?? "Failed to create order record.");
    }

    const { error: itemsErr } = await supabaseAdmin.from("order_items").insert(
      verifiedLineItems.map((li) => ({
        ...li,
        order_id: order.id,
      }))
    );

    if (itemsErr) {
      throw new Error(itemsErr.message);
    }

    return NextResponse.json({
      orderId: order.id,
      orderCode,
      razorpayOrderId: rzpOrder.id,
      amount: totalPaise,
      currency: "INR",
      keyId: razorpayKeyId,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to initiate checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
