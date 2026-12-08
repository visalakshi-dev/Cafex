import { NextRequest, NextResponse } from "next/server";
import { requireStaffUser } from "@/lib/supabase/adminAuth";

export async function PATCH(req: NextRequest) {
  const auth = await requireStaffUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { menuItemId, inStock } = (await req.json()) as {
      menuItemId?: string;
      inStock?: boolean;
    };

    if (!menuItemId || typeof inStock !== "boolean") {
      return NextResponse.json(
        { error: "Valid menuItemId and inStock boolean required." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.adminClient
      .from("menu_items")
      .update({ in_stock: inStock })
      .eq("id", menuItemId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ item: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to toggle stock.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
