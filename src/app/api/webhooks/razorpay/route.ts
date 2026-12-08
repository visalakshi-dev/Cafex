import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { markOrderPaidAndCreditLoyalty } from "@/lib/loyalty";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET not configured." },
        { status: 503 }
      );
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing x-razorpay-signature header." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!timingSafeHexEqual(expectedSignature, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
          };
        };
      };
    };

    const paymentEntity = payload.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;

    if (!razorpayOrderId || !razorpayPaymentId) {
      return NextResponse.json({ received: true, ignored: true });
    }

    if (
      payload.event === "payment.captured" ||
      payload.event === "order.paid"
    ) {
      await markOrderPaidAndCreditLoyalty({
        razorpayOrderId,
        razorpayPaymentId,
      });
    } else if (payload.event === "payment.failed") {
      const supabase = createSupabaseAdminClient();
      if (supabase) {
        await supabase
          .from("orders")
          .update({ payment_status: "failed" })
          .eq("razorpay_order_id", razorpayOrderId)
          .eq("payment_status", "pending");
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Webhook processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
