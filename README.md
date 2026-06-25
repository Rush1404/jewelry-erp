# Jina's Jewels ERP — Jewelry Retail & Manufacturing

A dark-mode, squared-aesthetic ERP built with Next.js (App Router), Supabase
(Postgres + RLS), Tailwind, Framer Motion, Radix, react-hook-form + Zod, and
bwip-js for barcodes.

Modules implemented so far: **Authentication**, **Item Catalog** (with
gemstones), and **Inventory + Barcodes**. Vendors, Customers, Invoices, and
Memos are scaffolded in the schema and sidebar but not yet built (those links
will 404 — expected).

---

## 1. Install

```bash
npm install
```

## 2. Environment

Copy the example and fill in your Supabase project's API values
(Project Settings → API):

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
```

## 3. Database

In the Supabase SQL editor, run these **in order**:

1. `supabase/schema.sql`
2. `supabase/migrations/0002_items_rpc_and_storage.sql`
3. `supabase/seed.sql`

This creates all tables + RLS, the `create_item_with_gemstones` RPC, the
private `item-images` storage bucket, and seeds standard metals.

## 4. Run

```bash
npm run dev
```

Open http://localhost:3000 — you'll be redirected to `/login`.

## 5. First account & access

1. Use the **Sign up** toggle on the login screen to create an account.
   (If email confirmation is on in Supabase, confirm via the link, or disable
   it under Authentication → Providers → Email for local testing.)
2. New users default to the `sales` role, which RLS blocks from writing items
   and inventory. Grant yourself admin **once**:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@store.com');
   ```

3. Sign out and back in so the new role loads. The **Items** and **Inventory**
   sidebar links are role-gated and will now appear.

## 6. Walk the loop

`/items/new` → create an item, add a gemstone, upload a photo
→ `/inventory/new` → stock a unit (lands on its printable label)
→ **Print Label** → check `/inventory` and `/dashboard` reflect the records.

---

## Notes

- **bwip-js v4** is required for the SVG barcode path; PNG works on any recent
  version.
- **Tailwind is pinned to v3** to match the `@tailwind` directives and config.
- The printable label is intentionally white (black-on-white barcodes scan
  reliably); the rest of the app is strictly dark.
