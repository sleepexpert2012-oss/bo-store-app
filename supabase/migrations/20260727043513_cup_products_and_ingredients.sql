create type public.material_type as enum ('ingredient', 'packaging', 'consumable');
create type public.fulfillment_mode as enum ('made_to_order', 'stocked');

alter type public.product_unit add value if not exists 'ly';

insert into public.units_of_measure (code, name, decimal_places)
values
  ('g', 'Gam', 1),
  ('ml', 'Mililít', 0),
  ('ly', 'Ly', 0)
on conflict (code) do update
set name = excluded.name,
    decimal_places = excluded.decimal_places;

alter table public.products
add column fulfillment_mode public.fulfillment_mode not null default 'stocked',
add column serving_size text;

alter table public.materials
add column material_type public.material_type not null default 'packaging',
add column requires_expiry boolean not null default false,
add column tracks_ripeness boolean not null default false;

alter table public.materials
add constraint materials_ripeness_requires_expiry_check
check (not tracks_ripeness or requires_expiry);

alter table public.material_batches
add column expiry_date date,
add column ripeness public.ripeness_level;

alter table public.material_batches
add constraint material_batches_expiry_check
check (expiry_date is null or expiry_date >= received_date);

create index material_batches_fefo_idx
on public.material_batches (material_id, expiry_date, received_date)
where qty_remaining > 0 and expiry_date is not null;

create index materials_type_active_idx
on public.materials (material_type, is_active, name);

alter table public.sales_order_items
alter column batch_id drop not null;

create table public.sales_order_item_consumptions (
  id uuid primary key default gen_random_uuid(),
  sales_order_item_id uuid not null references public.sales_order_items (id) on delete cascade,
  material_id uuid not null references public.materials (id),
  material_batch_id uuid references public.material_batches (id),
  qty numeric(14, 4) not null check (qty > 0),
  unit_cost bigint not null check (unit_cost >= 0),
  created_at timestamptz not null default now()
);

create index sales_item_consumptions_item_idx
on public.sales_order_item_consumptions (sales_order_item_id);

create index sales_item_consumptions_material_batch_idx
on public.sales_order_item_consumptions (material_id, material_batch_id);

alter table public.sales_order_item_consumptions enable row level security;
revoke all on public.sales_order_item_consumptions from anon, authenticated;
grant all on public.sales_order_item_consumptions to service_role;
