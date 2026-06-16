-- =============================================================================
-- JEWELRY ERP — DATABASE SCHEMA (PostgreSQL / Supabase)
-- =============================================================================
-- Design principles:
--   * Serialized inventory: each physical piece is its own row (inventory_units)
--     with a unique barcode. A unique ring = 1 item + 1 unit; a line of 50
--     identical earrings = 1 item + 50 units. Every unit can be barcoded.
--   * Money is numeric(12,2) — never float. Weights are numeric(10,3) grams.
--   * Enums + lookup tables for bounded values (space-efficient, 4 bytes each).
--   * Images live in Supabase Storage; tables store the object PATH only,
--     never blobs. Keeps the DB small and the free tier happy.
--   * Invoices/memos freeze their own totals (historical snapshot integrity).
-- =============================================================================

create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "citext";      -- case-insensitive email/sku

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------
create type user_role        as enum ('admin', 'sales', 'inventory_manager');
create type inventory_status as enum ('in_stock', 'reserved', 'sold', 'out_for_repair', 'on_memo', 'consignment', 'lost');
create type invoice_status   as enum ('draft', 'issued', 'paid', 'partially_paid', 'void');
create type memo_direction   as enum ('consignment_in', 'memo_out'); -- in: taking from vendor; out: giving to dealer/customer
create type memo_status      as enum ('open', 'partially_returned', 'closed', 'converted'); -- converted = item(s) sold off the memo

-- -----------------------------------------------------------------------------
-- SHARED: updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- -----------------------------------------------------------------------------
-- PROFILES  (extends auth.users with role + display info)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  role        user_role not null default 'sales',
  is_active   boolean   not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helper used by RLS. SECURITY DEFINER bypasses RLS to avoid recursion.
create or replace function public.current_user_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- LOOKUP: metal_types  (14k Yellow Gold, Platinum 950, etc.)
-- A table, not an enum — staff can add metals without a migration.
-- -----------------------------------------------------------------------------
create table public.metal_types (
  id         smallserial primary key,
  name       text not null unique,           -- e.g. '18k Yellow Gold'
  purity     numeric(5,4),                    -- e.g. 0.7500 for 18k
  is_active  boolean not null default true
);

-- -----------------------------------------------------------------------------
-- VENDORS
-- -----------------------------------------------------------------------------
create table public.vendors (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  contact_name   text,
  email          citext,
  phone          text,
  address        text,
  payment_terms  text,                        -- e.g. 'Net 30', 'COD'
  notes          text,
  is_active      boolean not null default true,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger trg_vendors_updated before update on public.vendors
  for each row execute function public.set_updated_at();
create index idx_vendors_name on public.vendors using gin (to_tsvector('simple', name));

-- -----------------------------------------------------------------------------
-- CUSTOMERS  (CRM)
-- -----------------------------------------------------------------------------
create table public.customers (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  email          citext,
  phone          text,
  address        text,
  ring_size      numeric(4,2),                -- US sizing, supports half/quarter sizes
  preferences    text,                        -- free-text: metals, styles, gemstones liked
  birthday       date,                        -- anniversary/birthday marketing
  notes          text,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger trg_customers_updated before update on public.customers
  for each row execute function public.set_updated_at();
create index idx_customers_name on public.customers using gin (to_tsvector('simple', full_name));
create index idx_customers_email on public.customers (email);

-- -----------------------------------------------------------------------------
-- ITEMS  (product catalog / design definition)
-- -----------------------------------------------------------------------------
create table public.items (
  id              uuid primary key default gen_random_uuid(),
  sku             citext not null unique,
  name            text not null,
  description     text,
  category        text,                        -- ring, necklace, bracelet, earrings...
  metal_type_id   smallint references public.metal_types(id) on delete restrict,
  gross_weight    numeric(10,3),               -- grams
  metal_weight    numeric(10,3),               -- grams of metal (for scrap/melt value)
  vendor_id       uuid references public.vendors(id) on delete set null, -- primary supplier
  cost_price      numeric(12,2),               -- landed material cost
  labor_cost      numeric(12,2) default 0,
  retail_price    numeric(12,2) not null default 0,
  image_path      text,                        -- Supabase Storage object path, NOT a blob
  is_active       boolean not null default true,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_items_updated before update on public.items
  for each row execute function public.set_updated_at();
create index idx_items_sku on public.items (sku);
create index idx_items_category on public.items (category);

-- -----------------------------------------------------------------------------
-- GEMSTONES  (one item can carry many stones: center + side stones)
-- Flexible text fields handle BOTH diamonds (GIA 4Cs) and colored stones
-- (sapphire/emerald/ruby) which don't share the diamond grading scales.
-- -----------------------------------------------------------------------------
create table public.gemstones (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid not null references public.items(id) on delete cascade,
  stone_type   text not null,                  -- 'Diamond', 'Sapphire', ...
  shape        text,                           -- Round, Princess, Oval, Emerald...
  carat        numeric(8,3),
  cut_grade    text,                           -- Excellent / VG / Good (diamonds)
  clarity      text,                           -- FL, IF, VVS1.. or 'eye-clean'
  color        text,                           -- D-Z, or 'Royal Blue', etc.
  quantity     smallint not null default 1,    -- e.g. 12 melee stones
  certificate  text,                           -- GIA/IGI report number
  created_at   timestamptz not null default now()
);
create index idx_gemstones_item on public.gemstones (item_id);

-- -----------------------------------------------------------------------------
-- INVENTORY_UNITS  (serialized — one row per physical piece)
-- This is what actually carries a barcode and a status.
-- -----------------------------------------------------------------------------
create table public.inventory_units (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references public.items(id) on delete restrict,
  barcode       citext not null unique,        -- printed on the jewelry tag
  serial_number text,                          -- optional manufacturer serial
  status        inventory_status not null default 'in_stock',
  location      text,                          -- 'Safe', 'Display Case 3', 'Window'
  acquisition_cost numeric(12,2),              -- actual cost of THIS piece
  acquired_from_vendor_id uuid references public.vendors(id) on delete set null,
  acquired_at   date default current_date,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger trg_units_updated before update on public.inventory_units
  for each row execute function public.set_updated_at();
create index idx_units_item on public.inventory_units (item_id);
create index idx_units_barcode on public.inventory_units (barcode);
-- Partial index: most queries hit sellable stock.
create index idx_units_status on public.inventory_units (status) where status = 'in_stock';

-- -----------------------------------------------------------------------------
-- INVOICES
-- -----------------------------------------------------------------------------
create table public.invoices (
  id              uuid primary key default gen_random_uuid(),
  invoice_number  text not null unique,        -- human-readable, e.g. INV-2026-0001
  customer_id     uuid references public.customers(id) on delete set null,
  status          invoice_status not null default 'draft',
  issue_date      date not null default current_date,
  due_date        date,
  subtotal        numeric(12,2) not null default 0,
  discount        numeric(12,2) not null default 0,
  tax_rate        numeric(6,4)  not null default 0,   -- e.g. 0.1300 (Ontario HST)
  tax_amount      numeric(12,2) not null default 0,
  total           numeric(12,2) not null default 0,
  amount_paid     numeric(12,2) not null default 0,
  notes           text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_invoices_updated before update on public.invoices
  for each row execute function public.set_updated_at();
create index idx_invoices_customer on public.invoices (customer_id);
create index idx_invoices_status on public.invoices (status);

create table public.invoice_line_items (
  id                uuid primary key default gen_random_uuid(),
  invoice_id        uuid not null references public.invoices(id) on delete cascade,
  inventory_unit_id uuid references public.inventory_units(id) on delete set null,
  item_id           uuid references public.items(id) on delete set null, -- denormalized for history
  description       text not null,             -- frozen snapshot of what was sold
  unit_price        numeric(12,2) not null,
  quantity          smallint not null default 1,
  line_total        numeric(12,2) not null
);
create index idx_inv_lines_invoice on public.invoice_line_items (invoice_id);
create index idx_inv_lines_unit on public.invoice_line_items (inventory_unit_id);

-- -----------------------------------------------------------------------------
-- PURCHASE MEMOS  (consignment in from vendors, or memo out to dealers/customers)
-- -----------------------------------------------------------------------------
create table public.memos (
  id            uuid primary key default gen_random_uuid(),
  memo_number   text not null unique,
  direction     memo_direction not null,
  status        memo_status not null default 'open',
  -- Exactly one counterparty depending on direction (enforced by CHECK):
  vendor_id     uuid references public.vendors(id) on delete set null,    -- consignment_in
  customer_id   uuid references public.customers(id) on delete set null,  -- memo_out
  dealer_name   text,                          -- for memo_out to a non-customer dealer
  issue_date    date not null default current_date,
  due_date      date,                          -- when items must be returned/settled
  notes         text,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint memo_counterparty_chk check (
    (direction = 'consignment_in' and vendor_id is not null)
    or
    (direction = 'memo_out' and (customer_id is not null or dealer_name is not null))
  )
);
create trigger trg_memos_updated before update on public.memos
  for each row execute function public.set_updated_at();
create index idx_memos_vendor on public.memos (vendor_id);
create index idx_memos_customer on public.memos (customer_id);

create table public.memo_line_items (
  id                uuid primary key default gen_random_uuid(),
  memo_id           uuid not null references public.memos(id) on delete cascade,
  inventory_unit_id uuid references public.inventory_units(id) on delete set null,
  item_id           uuid references public.items(id) on delete set null,
  description       text not null,
  agreed_price      numeric(12,2),             -- price if the dealer/customer buys it
  returned          boolean not null default false
);
create index idx_memo_lines_memo on public.memo_line_items (memo_id);

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
-- Policy model:
--   * Any authenticated, active user can READ operational data.
--   * Admins can do everything.
--   * inventory_manager owns items/inventory/vendors/memos writes.
--   * sales owns customers/invoices writes.
-- Tighten further per your real org chart — these are sane defaults.
-- =============================================================================

alter table public.profiles            enable row level security;
alter table public.metal_types         enable row level security;
alter table public.vendors             enable row level security;
alter table public.customers           enable row level security;
alter table public.items               enable row level security;
alter table public.gemstones           enable row level security;
alter table public.inventory_units     enable row level security;
alter table public.invoices            enable row level security;
alter table public.invoice_line_items  enable row level security;
alter table public.memos               enable row level security;
alter table public.memo_line_items     enable row level security;

-- PROFILES: you can read all profiles, edit your own; admins manage all.
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_self" on public.profiles
  for update to authenticated using (id = auth.uid());
create policy "profiles_admin_all" on public.profiles
  for all to authenticated using (current_user_role() = 'admin')
  with check (current_user_role() = 'admin');

-- Generic READ for all authenticated users on operational tables.
create policy "read_metal_types"        on public.metal_types        for select to authenticated using (true);
create policy "read_vendors"            on public.vendors            for select to authenticated using (true);
create policy "read_customers"          on public.customers          for select to authenticated using (true);
create policy "read_items"              on public.items              for select to authenticated using (true);
create policy "read_gemstones"          on public.gemstones          for select to authenticated using (true);
create policy "read_inventory_units"    on public.inventory_units    for select to authenticated using (true);
create policy "read_invoices"           on public.invoices           for select to authenticated using (true);
create policy "read_invoice_lines"      on public.invoice_line_items for select to authenticated using (true);
create policy "read_memos"              on public.memos              for select to authenticated using (true);
create policy "read_memo_lines"         on public.memo_line_items    for select to authenticated using (true);

-- WRITE: inventory_manager + admin own catalog/stock/vendors/memos.
create policy "write_vendors" on public.vendors
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_items" on public.items
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_gemstones" on public.gemstones
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_inventory_units" on public.inventory_units
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_memos" on public.memos
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_memo_lines" on public.memo_line_items
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));
create policy "write_metal_types" on public.metal_types
  for all to authenticated
  using (current_user_role() in ('admin','inventory_manager'))
  with check (current_user_role() in ('admin','inventory_manager'));

-- WRITE: sales + admin own CRM + invoicing.
create policy "write_customers" on public.customers
  for all to authenticated
  using (current_user_role() in ('admin','sales'))
  with check (current_user_role() in ('admin','sales'));
create policy "write_invoices" on public.invoices
  for all to authenticated
  using (current_user_role() in ('admin','sales'))
  with check (current_user_role() in ('admin','sales'));
create policy "write_invoice_lines" on public.invoice_line_items
  for all to authenticated
  using (current_user_role() in ('admin','sales'))
  with check (current_user_role() in ('admin','sales'));

-- =============================================================================
-- Optional: auto-mark a unit 'sold' when it's added to a non-draft invoice line.
-- Kept as a function you can wire to a trigger OR call from the app layer.
-- (Left un-triggered so you control timing; see Invoices module later.)
-- =============================================================================
create or replace function public.mark_unit_sold(p_unit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.inventory_units set status = 'sold' where id = p_unit_id;
end; $$;
