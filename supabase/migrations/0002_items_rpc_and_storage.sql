-- =============================================================================
-- MIGRATION 0002 — Item Catalog support
--   1. create_item_with_gemstones()  — atomic insert (item + gemstones)
--   2. item-images storage bucket + RLS
-- Run this AFTER schema.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Transactional insert.
--    A plpgsql function body runs in a SINGLE implicit transaction: if the
--    gemstone insert fails, the item insert rolls back too. SECURITY INVOKER
--    (the default) means RLS on items/gemstones still applies — only
--    admin / inventory_manager can write, exactly per schema.sql.
--    We extract values with ->> (text) + nullif()+cast so JSON nulls, missing
--    keys, and empty strings all collapse to SQL NULL cleanly.
-- -----------------------------------------------------------------------------
create or replace function public.create_item_with_gemstones(
  p_item       jsonb,
  p_gemstones  jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
as $$
declare
  v_item_id uuid;
begin
  insert into public.items (
    sku, name, description, category, metal_type_id,
    gross_weight, metal_weight, vendor_id,
    cost_price, labor_cost, retail_price, image_path, created_by
  )
  values (
    p_item->>'sku',
    p_item->>'name',
    nullif(p_item->>'description', ''),
    nullif(p_item->>'category', ''),
    nullif(p_item->>'metal_type_id', '')::smallint,
    nullif(p_item->>'gross_weight', '')::numeric,
    nullif(p_item->>'metal_weight', '')::numeric,
    nullif(p_item->>'vendor_id', '')::uuid,
    nullif(p_item->>'cost_price', '')::numeric,
    coalesce(nullif(p_item->>'labor_cost', '')::numeric, 0),
    coalesce(nullif(p_item->>'retail_price', '')::numeric, 0),
    nullif(p_item->>'image_path', ''),
    auth.uid()
  )
  returning id into v_item_id;

  if jsonb_array_length(p_gemstones) > 0 then
    insert into public.gemstones (
      item_id, stone_type, shape, carat,
      cut_grade, clarity, color, quantity, certificate
    )
    select
      v_item_id,
      g->>'stone_type',
      nullif(g->>'shape', ''),
      nullif(g->>'carat', '')::numeric,
      nullif(g->>'cut_grade', ''),
      nullif(g->>'clarity', ''),
      nullif(g->>'color', ''),
      coalesce(nullif(g->>'quantity', '')::smallint, 1),
      nullif(g->>'certificate', '')
    from jsonb_array_elements(p_gemstones) as g;
  end if;

  return v_item_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Private storage bucket for item photos. We store only the object PATH in
--    items.image_path (never a blob), and the detail view will mint short-lived
--    signed URLs. Private + role-gated keeps it secure.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', false)
on conflict (id) do nothing;

-- Authenticated staff can read item images.
create policy "item_images_read"
  on storage.objects for select to authenticated
  using (bucket_id = 'item-images');

-- Only catalog editors can upload.
create policy "item_images_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and public.current_user_role() in ('admin', 'inventory_manager')
  );

create policy "item_images_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-images'
    and public.current_user_role() in ('admin', 'inventory_manager')
  );
