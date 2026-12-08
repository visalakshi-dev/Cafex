import { Suspense } from "react";
import ShowcaseClient from "@/components/ShowcaseClient";
import { getAvailableModels } from "@/lib/models";
import { fetchInitialShowcaseData } from "@/lib/supabase/queries";

async function ShowcaseLoader() {
  const [models, initialData] = await Promise.all([
    Promise.resolve(getAvailableModels()),
    fetchInitialShowcaseData(),
  ]);

  return (
    <ShowcaseClient
      models={models}
      initialConfig={initialData.config}
      initialMenuItems={initialData.menuItems}
      initialTables={initialData.tables}
      supabaseConfigured={initialData.supabaseConfigured}
    />
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-oat-cream text-espresso">
          <div className="flex flex-col items-center gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-brass/30 border-t-brass" />
            <p className="font-editorial text-xl text-muted-ink">
              Warming up the espresso bar…
            </p>
          </div>
        </div>
      }
    >
      <ShowcaseLoader />
    </Suspense>
  );
}
