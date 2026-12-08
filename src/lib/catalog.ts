import type { ModifierGroup } from "@/lib/pricing";

export interface CafeMenuItem {
  id: string;
  slug: string;
  name: string;
  category: "coffee" | "pastry" | "beans" | "merch";
  description: string;
  basePricePaise: number;
  modelKey: "signature-drink" | "custom-cup" | "pastry-cloche" | "bean-bag";
  inStock: boolean;
  isSignature: boolean;
  modifiers: ModifierGroup[];
}

export interface CafeTable {
  id: string;
  tableNumber: number;
  dioramaNodeId: string;
  zoneLabel: "Window Bar" | "Oak Booth" | "Patio";
  capacity: number;
  hasPowerOutlet: boolean;
  isActive: boolean;
}

export interface CafeConfigData {
  isOpen: boolean;
  chalkboardTitle: string;
  chalkboardSubtitle: string;
  nowPlayingTrack: string;
}

export const DEFAULT_CAFE_CONFIG: CafeConfigData = {
  isOpen: true,
  chalkboardTitle: "Today's Artisan Pour",
  chalkboardSubtitle: "Monsoon Jaggery Cinnamon Latte — ₹260",
  nowPlayingTrack: "Khruangbin — Time (You and I)",
};

export const DEFAULT_MENU_ITEMS: CafeMenuItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "monsoon-jaggery-latte",
    name: "Monsoon Jaggery Cinnamon Latte",
    category: "coffee",
    description:
      "Double ristretto Chikmagalur espresso layered with hand-whisked palm jaggery, smoked Ceylon cinnamon, and velvety microfoam.",
    basePricePaise: 26000,
    modelKey: "signature-drink",
    inStock: true,
    isSignature: true,
    modifiers: [
      {
        group: "Temperature",
        options: [
          { label: "Hot Ceramic", delta: 0 },
          { label: "Iced Tumbler", delta: 2000 },
        ],
      },
      {
        group: "Size",
        options: [
          { label: "Regular (240ml)", delta: 0 },
          { label: "Large (340ml)", delta: 5000 },
        ],
      },
      {
        group: "Milk",
        options: [
          { label: "Farm Whole Milk", delta: 0 },
          { label: "Oat Milk", delta: 5000 },
          { label: "Almond Milk", delta: 5000 },
        ],
      },
      {
        group: "Add-ons",
        options: [
          { label: "Extra Espresso Shot", delta: 4500 },
          { label: "Cardamom Dust", delta: 2000 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "artisan-flat-white",
    name: "Estate Single-Origin Flat White",
    category: "coffee",
    description:
      "Ratnagiri Estate washed Arabica pulled at 9 bars with textured A2 dairy or barista oat milk.",
    basePricePaise: 24000,
    modelKey: "custom-cup",
    inStock: true,
    isSignature: false,
    modifiers: [
      {
        group: "Temperature",
        options: [
          { label: "Hot Ceramic", delta: 0 },
          { label: "Iced Tumbler", delta: 2000 },
        ],
      },
      {
        group: "Size",
        options: [
          { label: "Regular (210ml)", delta: 0 },
          { label: "Large (300ml)", delta: 4000 },
        ],
      },
      {
        group: "Milk",
        options: [
          { label: "Farm Whole Milk", delta: 0 },
          { label: "Oat Milk", delta: 5000 },
          { label: "Almond Milk", delta: 5000 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "brown-butter-croissant",
    name: "Cultured Brown Butter Croissant",
    category: "pastry",
    description:
      "27-layer hand-laminated French butter viennoiserie, baked crisp every morning at 7 AM.",
    basePricePaise: 22000,
    modelKey: "pastry-cloche",
    inStock: true,
    isSignature: false,
    modifiers: [
      {
        group: "Serve",
        options: [
          { label: "Warmed", delta: 0 },
          { label: "With Whipped Honey Butter", delta: 3500 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    slug: "chikmagalur-whole-beans",
    name: "Chikmagalur Monsoon Reserve (250g)",
    category: "beans",
    description:
      "Medium-light roast. Tasting notes of roasted hazelnut, dark jaggery, and wild fig.",
    basePricePaise: 58000,
    modelKey: "bean-bag",
    inStock: true,
    isSignature: false,
    modifiers: [
      {
        group: "Grind",
        options: [
          { label: "Whole Bean", delta: 0 },
          { label: "Espresso", delta: 0 },
          { label: "Pour Over / V60", delta: 0 },
          { label: "French Press", delta: 0 },
        ],
      },
    ],
  },
];

export const DEFAULT_CAFE_TABLES: CafeTable[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    tableNumber: 1,
    dioramaNodeId: "pod_window_bar_1",
    zoneLabel: "Window Bar",
    capacity: 2,
    hasPowerOutlet: true,
    isActive: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    tableNumber: 2,
    dioramaNodeId: "pod_window_bar_2",
    zoneLabel: "Window Bar",
    capacity: 2,
    hasPowerOutlet: true,
    isActive: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    tableNumber: 3,
    dioramaNodeId: "pod_oak_booth_1",
    zoneLabel: "Oak Booth",
    capacity: 4,
    hasPowerOutlet: true,
    isActive: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    tableNumber: 4,
    dioramaNodeId: "pod_oak_booth_2",
    zoneLabel: "Oak Booth",
    capacity: 4,
    hasPowerOutlet: false,
    isActive: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    tableNumber: 5,
    dioramaNodeId: "pod_patio_1",
    zoneLabel: "Patio",
    capacity: 2,
    hasPowerOutlet: false,
    isActive: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222206",
    tableNumber: 6,
    dioramaNodeId: "pod_patio_2",
    zoneLabel: "Patio",
    capacity: 4,
    hasPowerOutlet: false,
    isActive: true,
  },
];
