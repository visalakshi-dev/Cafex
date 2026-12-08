import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawPhone = searchParams.get("phone") ?? "";
    const phone = normalizePhone(rawPhone);

    if (phone.length < 10) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({
        configured: false,
        phone,
        points: 0,
        stamps: 0,
      });
    }

    const { data, error } = await supabase
      .from("loyalty_accounts")
      .select("phone, points, stamps")
      .eq("phone", phone)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      configured: true,
      phone,
      points: data?.points ?? 0,
      stamps: data?.stamps ?? 0,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load loyalty account";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
