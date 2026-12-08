import { NextRequest, NextResponse } from "next/server";
import { requireStaffUser } from "@/lib/supabase/adminAuth";

const VALID_RES_STATUSES = ["confirmed", "seated", "cancelled"] as const;

export async function PATCH(req: NextRequest) {
  const auth = await requireStaffUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { reservationId, status } = (await req.json()) as {
      reservationId?: string;
      status?: (typeof VALID_RES_STATUSES)[number];
    };

    if (
      !reservationId ||
      !status ||
      !VALID_RES_STATUSES.includes(status)
    ) {
      return NextResponse.json(
        { error: "Valid reservationId and status required." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.adminClient
      .from("reservations")
      .update({ status })
      .eq("id", reservationId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ reservation: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update reservation.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
