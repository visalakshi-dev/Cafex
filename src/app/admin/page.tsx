import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import AdminDashboardClient, {
  type AdminReservation,
  type KdsOrder,
} from "@/components/admin/AdminDashboardClient";
import { requireStaffUser } from "@/lib/supabase/adminAuth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/server";
import {
  mapConfigRow,
  mapMenuItemRow,
  type DbCafeConfigRow,
  type DbMenuItemRow,
} from "@/lib/supabase/queries";
import { DEFAULT_CAFE_CONFIG, DEFAULT_MENU_ITEMS } from "@/lib/catalog";

async function AdminLoader() {
  if (!isSupabaseAdminConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-oat-cream px-6 text-center">
        <div className="max-w-md space-y-3 rounded-3xl border border-warm-border bg-surface p-8">
          <h1 className="font-editorial text-3xl text-espresso">
            Admin Setup Required
          </h1>
          <p className="text-sm text-muted-ink">
            Configure Supabase environment variables in <code>.env.local</code>{" "}
            and create a staff user in Supabase Auth to access the KDS portal.
          </p>
          <Link
            href="/"
            className="inline-block rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-oat-cream"
          >
            Return to 3D Showcase
          </Link>
        </div>
      </div>
    );
  }

  const auth = await requireStaffUser();
  if (!auth) {
    redirect("/admin/login");
  }

  const [ordersRes, menuRes, resvRes, configRes] = await Promise.all([
    auth.adminClient
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(40),
    auth.adminClient
      .from("menu_items")
      .select("*")
      .order("created_at", { ascending: true }),
    auth.adminClient
      .from("reservations")
      .select("*, cafe_tables(table_number, zone_label)")
      .order("reservation_date", { ascending: true })
      .limit(50),
    auth.adminClient.from("cafe_config").select("*").eq("id", 1).maybeSingle(),
  ]);

  const initialReservations: AdminReservation[] = (resvRes.data ?? []).map(
    (row: Record<string, unknown>) => {
      const joined = row.cafe_tables as
        | { table_number?: number; zone_label?: string }
        | Array<{ table_number?: number; zone_label?: string }>
        | null;
      const tbl = Array.isArray(joined) ? joined[0] : joined;
      return {
        id: String(row.id),
        customer_name: String(row.customer_name),
        customer_phone: String(row.customer_phone),
        guests: Number(row.guests),
        reservation_date: String(row.reservation_date),
        time_slot: String(row.time_slot),
        status: row.status as AdminReservation["status"],
        table_number: tbl?.table_number,
        zone_label: tbl?.zone_label,
      };
    }
  );

  const initialConfig = configRes.data
    ? mapConfigRow(configRes.data as DbCafeConfigRow)
    : DEFAULT_CAFE_CONFIG;

  const initialMenuItems =
    menuRes.data && menuRes.data.length > 0
      ? (menuRes.data as DbMenuItemRow[]).map(mapMenuItemRow)
      : DEFAULT_MENU_ITEMS;

  return (
    <AdminDashboardClient
      staffEmail={auth.user.email ?? "Barista Staff"}
      initialOrders={(ordersRes.data ?? []) as KdsOrder[]}
      initialMenuItems={initialMenuItems}
      initialReservations={initialReservations}
      initialConfig={initialConfig}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-oat-cream text-espresso">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brass/30 border-t-brass" />
        </div>
      }
    >
      <AdminLoader />
    </Suspense>
  );
}
