-- =============================================================================
-- SEED — metal_types
-- Run after schema.sql (and 0002_items_rpc_and_storage.sql).
-- =============================================================================
insert into public.metal_types (name, purity) values
  ('10k Yellow Gold',  0.4167),
  ('14k Yellow Gold',  0.5833),
  ('14k White Gold',   0.5833),
  ('14k Rose Gold',    0.5833),
  ('18k Yellow Gold',  0.7500),
  ('18k White Gold',   0.7500),
  ('18k Rose Gold',    0.7500),
  ('22k Yellow Gold',  0.9167),
  ('24k Gold',         0.9990),
  ('Platinum 950',     0.9500),
  ('Platinum 900',     0.9000),
  ('Palladium 950',    0.9500),
  ('Sterling Silver',  0.9250),
  ('Titanium',         null)
on conflict (name) do nothing;
