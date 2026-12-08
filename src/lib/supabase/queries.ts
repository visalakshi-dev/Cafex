import {
  DEFAULT_CAFE_CONFIG,
  DEFAULT_CAFE_TABLES,
  DEFAULT_MENU_ITEMS,
  type CafeConfigData,
  type CafeMenuItem,
  type CafeTable,
} from "@/lib/catalog";
import { createClient } from "@supabase/supabase-js";
import type { ModifierGroup } from "@/lib/pricing";

export interface DbCafeConfigRow {
  id: number;
  is_open: boolean;
  chalkboard_title: string;
  chalkboard_subtitle: string;
  now_playing_track: string;
  updated_at?: string;
}

export interface DbMenuItemRow {
  id: string;
  slug: string;
  name: string;
  category: "coffee" | "pastry" | "beans" | "merch";
  description: string | null;
  base_price_paise: number;
  model_key: "signature-drink" | "custom-cup" | "pastry-cloche" | "bean-bag";
  in_stock: boolean;
  is_signature: boolean;
  modifiers: ModifierGroup[] | null;
}

export interface DbCafeTableRow {
  id: string;
  table_number: number;
  diorama_node_id: string;
  zone_label: "Window Bar" | "Oak Booth" | "Patio";
  capacity: number;
  has_power_outlet: boolean;
  is_active: boolean;
}

export function mapConfigRow(row: DbCafeConfigRow): CafeConfigData {
  return {
    isOpen: row.is_open,
    chalkboardTitle: row.chalkboard_title,
    chalkboardSubtitle: row.chalkboard_subtitle,
    nowPlayingTrack: row.now_playing_track,
  };
}

export function mapMenuItemRow(row: DbMenuItemRow): CafeMenuItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description ?? "",
    basePricePaise: row.base_price_paise,
    modelKey: row.model_key,
    inStock: row.in_stock,
    isSignature: row.is_signature,
    modifiers: Array.isArray(row.modifiers) ? row.modifiers : [],
  };
}

export function mapCafeTableRow(row: DbCafeTableRow): CafeTable {
  return {
    id: row.id,
    tableNumber: row.table_number,
    dioramaNodeId: row.diorama_node_id,
    zoneLabel: row.zone_label,
    capacity: row.capacity,
    hasPowerOutlet: row.has_power_outlet,
    isActive: row.is_active,
  };
}

export interface InitialShowcaseData {
  config: CafeConfigData;
  menuItems: CafeMenuItem[];
  tables: CafeTable[];
  supabaseConfigured: boolean;
}

export async function fetchInitialShowcaseData(): Promise<InitialShowcaseData> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      config: DEFAULT_CAFE_CONFIG,
      menuItems: DEFAULT_MENU_ITEMS,
      tables: DEFAULT_CAFE_TABLES,
      supabaseConfigured: false,
    };
  }

  try {
    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [configRes, menuRes, tablesRes] = await Promise.all([
      supabase.from("cafe_config").select("*").eq("id", 1).maybeSingle(),
      supabase.from("menu_items").select("*").order("created_at", { ascending: true }),
      supabase.from("cafe_tables").select("*").order("table_number", { ascending: true }),
    ]);

    const config = configRes.data
      ? mapConfigRow(configRes.data as DbCafeConfigRow)
      : DEFAULT_CAFE_CONFIG;

    const menuItems =
      menuRes.data && menuRes.data.length > 0
        ? (menuRes.data as DbMenuItemRow[]).map(mapMenuItemRow)
        : DEFAULT_MENU_ITEMS;

    const tables =
      tablesRes.data && tablesRes.data.length > 0
        ? (tablesRes.data as DbCafeTableRow[]).map(mapCafeTableRow)
        : DEFAULT_CAFE_TABLES;

    return {
      config,
      menuItems,
      tables,
      supabaseConfigured: true,
    };
  } catch (err) {
    console.warn("[fetchInitialShowcaseData] Falling back to defaults:", err);
    return {
      config: DEFAULT_CAFE_CONFIG,
      menuItems: DEFAULT_MENU_ITEMS,
      tables: DEFAULT_CAFE_TABLES,
      supabaseConfigured: true,
    };
  }
}
