-- Warm Artisan 3D Cafe — Production Supabase Schema
-- All monetary values are stored in INR paise (integers): e.g., ₹260 = 26000

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. LIVE CAFE AESTHETICS & CONFIG (Connected to 3D Chalkboard & Status)
create table if not exists cafe_config (
  id int primary key default 1,
  is_open boolean default true,
  chalkboard_title text default 'Today''s Artisan Pour',
  chalkboard_subtitle text default 'Monsoon Jaggery Cinnamon Latte — ₹260',
  now_playing_track text default 'Khruangbin — Time (You and I)',
  updated_at timestamptz default now()
);
insert into cafe_config (id) values (1) on conflict do nothing;

-- 2. MENU ITEMS (Linked to 3D Model Keys)
create table if not exists menu_items (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('coffee', 'pastry', 'beans', 'merch')),
  description text,
  base_price_paise int not null check (base_price_paise >= 0),
  model_key text not null,          -- e.g., 'pastry-cloche', 'bean-bag', 'custom-cup', 'signature-drink'
  in_stock boolean default true,
  is_signature boolean default false,
  modifiers jsonb default '[]'::jsonb, -- [{ "group": "Milk", "options": [{"label": "Oat Milk", "delta": 5000}] }]
  created_at timestamptz default now()
);

-- 3. PHYSICAL CAFE TABLES (Linked to 3D Diorama Mesh IDs)
create table if not exists cafe_tables (
  id uuid primary key default uuid_generate_v4(),
  table_number int unique not null,
  diorama_node_id text unique not null, -- Exact mesh name in cafe-diorama.glb
  zone_label text not null,             -- e.g., 'Sunlit Window Bar'
  capacity int not null check (capacity > 0),
  has_power_outlet boolean default false,
  is_active boolean default true
);

-- 4. TABLE RESERVATIONS
create table if not exists reservations (
  id uuid primary key default uuid_generate_v4(),
  table_id uuid references cafe_tables(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  guests int not null check (guests > 0),
  reservation_date date not null,
  time_slot text not null,              -- e.g., '17:00'
  status text default 'confirmed' check (status in ('confirmed', 'seated', 'cancelled')),
  created_at timestamptz default now(),
  unique (table_id, reservation_date, time_slot) -- Prevents double booking at DB level
);

-- 5. ORDERS & LINE ITEMS
create table if not exists orders (
  id uuid primary key default uuid_generate_v4(),
  order_code text unique not null,      -- e.g., 'ART-1042'
  order_mode text not null check (order_mode in ('dine_in', 'pickup', 'delivery')),
  table_number int,
  pickup_slot text,
  delivery_address jsonb,
  customer_name text not null,
  customer_phone text not null,
  subtotal_paise int not null,
  tax_paise int not null,
  total_paise int not null,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  payment_status text default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  kitchen_status text default 'queued' check (kitchen_status in ('queued', 'preparing', 'ready', 'completed')),
  created_at timestamptz default now()
);

create table if not exists order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id),
  item_name text not null,
  quantity int not null check (quantity > 0),
  selected_modifiers jsonb default '[]'::jsonb,
  unit_price_paise int not null
);

-- 6. LOYALTY ACCOUNTS
create table if not exists loyalty_accounts (
  phone text primary key,
  points int default 0,
  stamps int default 0,
  updated_at timestamptz default now()
);

-- Enable Realtime on tables needed for live UI & KDS
alter publication supabase_realtime add table cafe_config, menu_items, orders, reservations;

-- Basic RLS Policies (Public read for catalog/config; authenticated staff or service role for mutations)
alter table cafe_config enable row level security;
alter table menu_items enable row level security;
alter table cafe_tables enable row level security;
alter table reservations enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table loyalty_accounts enable row level security;

create policy "Public read config" on cafe_config for select using (true);
create policy "Public read menu" on menu_items for select using (true);
create policy "Public read tables" on cafe_tables for select using (true);
create policy "Public read reservation slots" on reservations for select using (true);
create policy "Public read order tracker" on orders for select using (true);
create policy "Public read order items" on order_items for select using (true);

-- Authenticated staff (Admin / KDS) mutation policies
create policy "Staff update config" on cafe_config for update to authenticated using (true) with check (true);
create policy "Staff update menu" on menu_items for update to authenticated using (true) with check (true);
create policy "Staff update orders" on orders for update to authenticated using (true) with check (true);
create policy "Staff update reservations" on reservations for update to authenticated using (true) with check (true);

-- Seed Initial Menu & Tables
insert into menu_items (slug, name, category, description, base_price_paise, model_key, in_stock, is_signature, modifiers)
values
  (
    'monsoon-jaggery-latte',
    'Monsoon Jaggery Cinnamon Latte',
    'coffee',
    'Double ristretto Chikmagalur espresso layered with hand-whisked palm jaggery, smoked Ceylon cinnamon, and velvety microfoam.',
    26000,
    'signature-drink',
    true,
    true,
    '[
      {"group": "Temperature", "options": [{"label": "Hot Ceramic", "delta": 0}, {"label": "Iced Tumbler", "delta": 2000}]},
      {"group": "Size", "options": [{"label": "Regular (240ml)", "delta": 0}, {"label": "Large (340ml)", "delta": 5000}]},
      {"group": "Milk", "options": [{"label": "Farm Whole Milk", "delta": 0}, {"label": "Oat Milk", "delta": 5000}, {"label": "Almond Milk", "delta": 5000}]},
      {"group": "Add-ons", "options": [{"label": "Extra Espresso Shot", "delta": 4500}, {"label": "Cardamom Dust", "delta": 2000}]}
    ]'::jsonb
  ),
  (
    'artisan-flat-white',
    'Estate Single-Origin Flat White',
    'coffee',
    'Ratnagiri Estate washed Arabica pulled at 9 bars with textured A2 dairy or oat milk.',
    24000,
    'custom-cup',
    true,
    false,
    '[
      {"group": "Temperature", "options": [{"label": "Hot Ceramic", "delta": 0}, {"label": "Iced Tumbler", "delta": 2000}]},
      {"group": "Size", "options": [{"label": "Regular (210ml)", "delta": 0}, {"label": "Large (300ml)", "delta": 4000}]},
      {"group": "Milk", "options": [{"label": "Farm Whole Milk", "delta": 0}, {"label": "Oat Milk", "delta": 5000}, {"label": "Almond Milk", "delta": 5000}]}
    ]'::jsonb
  ),
  (
    'brown-butter-croissant',
    'Cultured Brown Butter Croissant',
    'pastry',
    '27-layer hand-laminated French butter viennoiserie, baked crisp every morning at 7 AM.',
    22000,
    'pastry-cloche',
    true,
    false,
    '[
      {"group": "Serve", "options": [{"label": "Warmed", "delta": 0}, {"label": "With Whipped Honey Butter", "delta": 3500}]}
    ]'::jsonb
  ),
  (
    'chikmagalur-whole-beans',
    'Chikmagalur Monsoon Reserve (250g)',
    'beans',
    'Medium-light roast. Tasting notes of roasted hazelnut, dark jaggery, and wild fig.',
    58000,
    'bean-bag',
    true,
    false,
    '[
      {"group": "Grind", "options": [{"label": "Whole Bean", "delta": 0}, {"label": "Espresso", "delta": 0}, {"label": "Pour Over / V60", "delta": 0}, {"label": "French Press", "delta": 0}]}
    ]'::jsonb
  )
on conflict (slug) do nothing;

insert into cafe_tables (table_number, diorama_node_id, zone_label, capacity, has_power_outlet)
values
  (1, 'pod_window_bar_1', 'Window Bar', 2, true),
  (2, 'pod_window_bar_2', 'Window Bar', 2, true),
  (3, 'pod_oak_booth_1', 'Oak Booth', 4, true),
  (4, 'pod_oak_booth_2', 'Oak Booth', 4, false),
  (5, 'pod_patio_1', 'Patio', 2, false),
  (6, 'pod_patio_2', 'Patio', 4, false)
on conflict (table_number) do nothing;
