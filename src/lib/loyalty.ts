import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Idempotently marks an order as paid (only if not already paid) and credits loyalty stamps + points.
 * Safe against concurrent /api/checkout/verify and /api/webhooks/razorpay calls.
 */
export async function markOrderPaidAndCreditLoyalty(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<{ orderId: string; alreadyPaid: boolean } | null> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("orders")
    .select("id, customer_phone, total_paise, payment_status")
    .eq("razorpay_order_id", params.razorpayOrderId)
    .maybeSingle();

  if (!existing) return null;
  if (existing.payment_status === "paid") {
    return { orderId: existing.id, alreadyPaid: true };
  }

  // Conditional update ensures only ONE concurrent caller transitions pending -> paid
  const { data: updatedRows, error: updateErr } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      razorpay_payment_id: params.razorpayPaymentId,
    })
    .eq("id", existing.id)
    .neq("payment_status", "paid")
    .select("id, customer_phone, total_paise");

  if (updateErr) {
    throw new Error(updateErr.message);
  }

  if (!updatedRows || updatedRows.length === 0) {
    return { orderId: existing.id, alreadyPaid: true };
  }

  const paidOrder = updatedRows[0];
  const earnedPoints = Math.max(1, Math.floor(paidOrder.total_paise / 1000));

  const { data: loyalty } = await supabase
    .from("loyalty_accounts")
    .select("phone, points, stamps")
    .eq("phone", paidOrder.customer_phone)
    .maybeSingle();

  if (loyalty) {
    await supabase
      .from("loyalty_accounts")
      .update({
        points: loyalty.points + earnedPoints,
        stamps: loyalty.stamps + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("phone", paidOrder.customer_phone);
  } else {
    await supabase.from("loyalty_accounts").insert({
      phone: paidOrder.customer_phone,
      points: earnedPoints,
      stamps: 1,
      updated_at: new Date().toISOString(),
    });
  }

  return { orderId: paidOrder.id, alreadyPaid: false };
}
