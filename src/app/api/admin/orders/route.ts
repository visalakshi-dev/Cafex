import { NextRequest, NextResponse } from "next/server";
import { requireStaffUser } from "@/lib/supabase/adminAuth";

const VALID_STATUSES = ["queued", "preparing", "ready", "completed"] as const;

export async function PATCH(req: NextRequest) {
  const auth = await requireStaffUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { orderId, kitchenStatus } = (await req.json()) as {
      orderId?: string;
      kitchenStatus?: (typeof VALID_STATUSES)[number];
    };

    if (!orderId || !kitchenStatus || !VALID_STATUSES.includes(kitchenStatus)) {
      return NextResponse.json(
        { error: "Valid orderId and kitchenStatus required." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.adminClient
      .from("orders")
      .update({ kitchen_status: kitchenStatus })
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ order: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update order status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
