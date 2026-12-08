# Kala & Crema — Warm Artisan 3D Cafe

Production-grade Next.js (App Router, TypeScript), React Three Fiber, GSAP ScrollTrigger, Zustand, Supabase Realtime, and Razorpay platform for an artisan Indian cafe & roastery.

## Key Features

- **Apple-Style 3D Showcase (`/`):**
  - Floating Hero centerpiece with steam wisps, cursor parallax, and automatic evening 3200K lighting shift (6:00 PM – 6:00 AM local time).
  - GSAP ScrollTrigger exploded signature drink reveal (`Monsoon Jaggery Cinnamon Latte`).
  - Interactive Tasting Pedestal swapping Hot Ceramic Mug ↔ Iced Tumbler live and lifting the glass pastry cloche on hover.
  - 360° Roastery Shelf coffee bag inspector with grind selector.
  - Interactive 3D Cafe Seating Diorama (`Window Bar`, `Oak Booth`, `Patio`) with conflict-safe table slot booking.
  - 3D Metallic Loyalty Card + `"Now Playing in Cafe"` spinning vinyl turntable & Web Audio ambience toggle.
- **Server-Verified Razorpay Checkout & Webhooks (`/api/checkout`, `/api/webhooks/razorpay`):**
  - Integer INR paise math (`₹260 = 26000`) with 5% GST recomputed on the server.
  - Timing-safe HMAC-SHA256 signature verification and idempotent loyalty stamp crediting.
- **Live Order Tracker (`/orders/[id]`):**
  - Real-time status updates (`Queued → Preparing → Ready → Completed`) via Supabase Realtime.
- **Staff-Protected Admin & KDS (`/admin` & `/admin/login`):**
  - Live incoming order queue with notification chime, 1-tap menu stock toggles, table reservation manager, QR table URLs (`/?table=1..6`), and Live Chalkboard / Now-Playing CMS.

## Setup

1. Copy `.env.example` to `.env.local` and fill in your Supabase and Razorpay keys.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
3. Create a staff user in Supabase Auth (Authentication → Users) to sign in at `/admin/login`.
4. Drop your optimized `.glb` assets (`< 1.5 MB`, Draco-compressed) into `public/models/`:
   - `hero-mug.glb`
   - `signature-drink.glb`
   - `pastry-cloche.glb`
   - `bean-bag.glb`
   - `cafe-diorama.glb`
   *(Clean procedural 3D meshes render automatically until `.glb` files are present.)*

## Commands

```bash
npm run dev      # Local development server
npm run build    # Production build
npm run lint     # ESLint
npm test         # Unit QA suite (INR paise, GST, ?table=N, HMAC-SHA256)
npx tsc --noEmit # TypeScript typecheck
```
