import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import OrderTrackerClient, {
  type OrderItemRecord,
  type OrderRecord,
} from "@/components/orders/OrderTrackerClient";

async function OrderLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-oat-cream px-6 text-center">
        <div className="max-w-md space-y-3 rounded-3xl border border-warm-border bg-surface p-8">
          <h1 className="font-editorial text-3xl text-espresso">
            Database Not Configured
          </h1>
          <p className="text-sm text-muted-ink">
            Configure Supabase keys in <code>.env.local</code> to track live
            orders.
          </p>
          <Link
            href="/"
            className="inline-block rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-oat-cream"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const { data: items } = await supabase
    .from("order_items")
    .select("id, item_name, quantity, selected_modifiers, unit_price_paise")
    .eq("order_id", id);

  return (
    <OrderTrackerClient
      initialOrder={order as OrderRecord}
      items={(items ?? []) as OrderItemRecord[]}
    />
  );
}

export default function OrderTrackerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-oat-cream text-espresso">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brass/30 border-t-brass" />
        </div>
      }
    >
      <OrderLoader params={params} />
    </Suspense>
  );
}
