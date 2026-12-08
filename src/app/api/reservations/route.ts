import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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
    const date = searchParams.get("date");
    const timeSlot = searchParams.get("timeSlot");

    if (!date || !DATE_RE.test(date) || !timeSlot) {
      return NextResponse.json(
        { error: "Valid date (YYYY-MM-DD) and timeSlot are required" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({
        configured: false,
        bookedTableNumbers: [],
        bookedTableIds: [],
      });
    }

    const { data, error } = await supabase
      .from("reservations")
      .select("table_id, cafe_tables(table_number)")
      .eq("reservation_date", date)
      .eq("time_slot", timeSlot)
      .neq("status", "cancelled");

    if (error) {
      throw new Error(error.message);
    }

    const bookedTableIds: string[] = [];
    const bookedTableNumbers: number[] = [];

    for (const row of data ?? []) {
      if (row.table_id) {
        bookedTableIds.push(row.table_id);
      }
      const joined = row.cafe_tables as
        | { table_number?: number }
        | Array<{ table_number?: number }>
        | null;
      const tableNum = Array.isArray(joined)
        ? joined[0]?.table_number
        : joined?.table_number;
      if (typeof tableNum === "number") {
        bookedTableNumbers.push(tableNum);
      }
    }

    return NextResponse.json({
      configured: true,
      bookedTableIds,
      bookedTableNumbers,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch reservations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      tableId,
      tableNumber,
      reservationDate,
      timeSlot,
      guests,
      customerName,
      customerPhone,
    } = body as {
      tableId?: string;
      tableNumber?: number;
      reservationDate?: string;
      timeSlot?: string;
      guests?: number;
      customerName?: string;
      customerPhone?: string;
    };

    if (!reservationDate || !DATE_RE.test(reservationDate)) {
      return NextResponse.json(
        { error: "Please select a valid reservation date (YYYY-MM-DD)." },
        { status: 400 }
      );
    }
    if (!timeSlot || timeSlot.trim().length < 3) {
      return NextResponse.json(
        { error: "Please select a time slot." },
        { status: 400 }
      );
    }
    if (!customerName || customerName.trim().length < 2) {
      return NextResponse.json(
        { error: "Please enter your name (at least 2 characters)." },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(customerPhone ?? "");
    if (normalizedPhone.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    const guestCount = Number(guests ?? 1);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 12) {
      return NextResponse.json(
        { error: "Guest count must be between 1 and 12." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        {
          configured: false,
          error:
            "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.",
        },
        { status: 503 }
      );
    }

    // 1. Resolve physical cafe table and verify capacity & active status
    let tableQuery = supabase.from("cafe_tables").select("*");
    if (tableId) {
      tableQuery = tableQuery.eq("id", tableId);
    } else if (typeof tableNumber === "number") {
      tableQuery = tableQuery.eq("table_number", tableNumber);
    } else {
      return NextResponse.json(
        { error: "Please select a table from the 3D floorplan." },
        { status: 400 }
      );
    }

    const { data: table, error: tableErr } = await tableQuery.maybeSingle();
    if (tableErr || !table) {
      return NextResponse.json(
        { error: "Selected table could not be found." },
        { status: 404 }
      );
    }
    if (!table.is_active) {
      return NextResponse.json(
        { error: `Table #${table.table_number} is currently unavailable.` },
        { status: 400 }
      );
    }
    if (guestCount > table.capacity) {
      return NextResponse.json(
        {
          error: `Table #${table.table_number} seats up to ${table.capacity} guests. Please choose a larger booth or patio table.`,
        },
        { status: 400 }
      );
    }

    // 2. Check existing slot (allows re-booking if prior booking was cancelled)
    const { data: existing } = await supabase
      .from("reservations")
      .select("id, status")
      .eq("table_id", table.id)
      .eq("reservation_date", reservationDate)
      .eq("time_slot", timeSlot)
      .maybeSingle();

    if (existing && existing.status !== "cancelled") {
      return NextResponse.json(
        {
          error: `Table #${table.table_number} is already reserved for ${timeSlot} on ${reservationDate}.`,
        },
        { status: 409 }
      );
    }

    if (existing && existing.status === "cancelled") {
      await supabase.from("reservations").delete().eq("id", existing.id);
    }

    // 3. Atomic insert protected by unique(table_id, reservation_date, time_slot)
    const { data: reservation, error: insertErr } = await supabase
      .from("reservations")
      .insert({
        table_id: table.id,
        customer_name: customerName.trim(),
        customer_phone: normalizedPhone,
        guests: guestCount,
        reservation_date: reservationDate,
        time_slot: timeSlot,
        status: "confirmed",
      })
      .select()
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json(
          {
            error: `Table #${table.table_number} was just booked for ${timeSlot}. Please pick another seat.`,
          },
          { status: 409 }
        );
      }
      throw new Error(insertErr.message);
    }

    return NextResponse.json(
      {
        configured: true,
        reservation,
        table: {
          id: table.id,
          tableNumber: table.table_number,
          zoneLabel: table.zone_label,
          capacity: table.capacity,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create reservation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
