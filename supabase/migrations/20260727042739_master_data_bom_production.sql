create type public.product_type as enum ('fresh', 'packed', 'resale');
create type public.category_applies_to as enum ('product', 'material', 'both');
create type public.bom_status as enum ('draft', 'active', 'inactive');
create type public.production_order_status as enum (
  'draft', 'released', 'in_progress', 'completed', 'cancelled'
);
create type public.material_movement_type as enum (
  'purchase_in', 'production_out', 'adjust_in', 'adjust_out', 'supplier_return_out'
);

alter type public.stock_movement_type add value if not exists 'production_in';
alter type public.stock_movement_type add value if not exists 'production_out';
alter type public.cash_category add value if not exists 'san_xuat';

create table public.units_of_measure (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = lower(code) and char_length(trim(code)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  decimal_places smallint not null default 0 check (decimal_places between 0 and 4),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.item_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) > 0),
  applies_to public.category_applies_to not null default 'both',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.units_of_measure (code, name, decimal_places)
values
  ('kg', 'Kilôgam', 2),
  ('qua', 'Quả', 0),
  ('thung', 'Thùng', 0),
  ('cai', 'Cái', 0),
  ('cuon', 'Cuộn', 0)
on conflict (code) do update
set name = excluded.name,
    decimal_places = excluded.decimal_places;

insert into public.item_categories (name, applies_to)
values
  ('Bơ tươi', 'product'),
  ('Thành phẩm đóng gói', 'product'),
  ('Bao bì', 'material'),
  ('Tem nhãn', 'material'),
  ('Vật tư đóng gói', 'material')
on conflict (name) do nothing;

alter table public.products
add column product_type public.product_type not null default 'fresh';

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (char_length(trim(sku)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  category text not null,
  uom_code text not null references public.units_of_measure (code),
  min_stock_alert numeric(14, 2) not null default 0 check (min_stock_alert >= 0),
  default_unit_cost bigint not null default 0 check (default_unit_cost >= 0),
  track_by_batch boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.purchase_order_items
alter column product_id drop not null;

alter table public.purchase_order_items
add column material_id uuid references public.materials (id);

alter table public.purchase_order_items
add constraint purchase_order_items_one_item_check
check (num_nonnulls(product_id, material_id) = 1);

alter table public.purchase_order_items
drop constraint if exists purchase_order_items_purchase_order_id_product_id_key;

create unique index purchase_order_items_product_unique_idx
on public.purchase_order_items (purchase_order_id, product_id)
where product_id is not null;

create unique index purchase_order_items_material_unique_idx
on public.purchase_order_items (purchase_order_id, material_id)
where material_id is not null;

create table public.material_batches (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials (id),
  purchase_order_id uuid references public.purchase_orders (id),
  batch_code text not null,
  received_date date not null,
  unit_cost bigint not null check (unit_cost >= 0),
  qty_received numeric(14, 2) not null check (qty_received > 0),
  qty_remaining numeric(14, 2) not null check (qty_remaining >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (material_id, batch_code),
  check (qty_remaining <= qty_received)
);

create table public.boms (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  version integer not null check (version > 0),
  status public.bom_status not null default 'draft',
  output_qty numeric(14, 2) not null check (output_qty > 0),
  effective_from date,
  note text,
  created_by uuid not null references public.profiles (id),
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, version),
  check (
    (status = 'active' and effective_from is not null and approved_by is not null and approved_at is not null)
    or status <> 'active'
  )
);

create unique index boms_one_active_product_idx
on public.boms (product_id)
where status = 'active';

create table public.bom_items (
  id uuid primary key default gen_random_uuid(),
  bom_id uuid not null references public.boms (id) on delete cascade,
  component_product_id uuid references public.products (id),
  material_id uuid references public.materials (id),
  qty numeric(14, 4) not null check (qty > 0),
  process_wastage_percent numeric(5, 2) not null default 0
    check (process_wastage_percent between 0 and 100),
  sequence integer not null default 1 check (sequence > 0),
  created_at timestamptz not null default now(),
  check (num_nonnulls(component_product_id, material_id) = 1)
);

create unique index bom_items_product_unique_idx
on public.bom_items (bom_id, component_product_id)
where component_product_id is not null;

create unique index bom_items_material_unique_idx
on public.bom_items (bom_id, material_id)
where material_id is not null;

create table public.production_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(trim(code)) > 0),
  product_id uuid not null references public.products (id),
  bom_id uuid not null references public.boms (id),
  status public.production_order_status not null default 'draft',
  planned_qty numeric(14, 2) not null check (planned_qty > 0),
  actual_qty numeric(14, 2) check (actual_qty > 0),
  planned_date date not null default current_date,
  completed_at timestamptz,
  note text,
  created_by uuid not null references public.profiles (id),
  completed_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'completed' and actual_qty is not null and completed_at is not null and completed_by is not null)
    or status <> 'completed'
  )
);

alter table public.batches
add column production_order_id uuid references public.production_orders (id);

create table public.production_consumptions (
  id uuid primary key default gen_random_uuid(),
  production_order_id uuid not null references public.production_orders (id) on delete cascade,
  product_id uuid references public.products (id),
  material_id uuid references public.materials (id),
  batch_id uuid references public.batches (id),
  material_batch_id uuid references public.material_batches (id),
  standard_qty numeric(14, 4) not null check (standard_qty > 0),
  actual_qty numeric(14, 4) not null check (actual_qty >= 0),
  wastage_qty numeric(14, 4) not null default 0 check (wastage_qty >= 0),
  unit_cost bigint not null check (unit_cost >= 0),
  created_at timestamptz not null default now(),
  check (num_nonnulls(product_id, material_id) = 1),
  check (
    (product_id is not null and batch_id is not null and material_batch_id is null)
    or
    (material_id is not null and batch_id is null)
  )
);

create table public.material_stock_movements (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials (id),
  material_batch_id uuid references public.material_batches (id),
  type public.material_movement_type not null,
  qty numeric(14, 2) not null check (qty > 0),
  reason text,
  ref_table text,
  ref_id uuid,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.production_wastage_records (
  id uuid primary key default gen_random_uuid(),
  production_order_id uuid not null references public.production_orders (id),
  product_id uuid references public.products (id),
  material_id uuid references public.materials (id),
  qty numeric(14, 2) not null check (qty > 0),
  unit_cost bigint not null check (unit_cost >= 0),
  reason text not null check (char_length(trim(reason)) > 0),
  recorded_by uuid not null references public.profiles (id),
  recorded_at timestamptz not null default now(),
  check (num_nonnulls(product_id, material_id) = 1)
);

create table public.material_stocktake_items (
  id uuid primary key default gen_random_uuid(),
  stocktake_id uuid not null references public.stocktakes (id) on delete cascade,
  material_id uuid not null references public.materials (id),
  system_qty numeric(14, 2) not null check (system_qty >= 0),
  counted_qty numeric(14, 2) not null check (counted_qty >= 0),
  variance numeric(14, 2) generated always as (counted_qty - system_qty) stored,
  created_at timestamptz not null default now(),
  unique (stocktake_id, material_id)
);

create index materials_active_name_idx on public.materials (is_active, name);
create index material_batches_available_idx
on public.material_batches (material_id, received_date)
where qty_remaining > 0;
create index boms_product_effective_idx
on public.boms (product_id, effective_from desc, version desc);
create index production_orders_open_idx
on public.production_orders (planned_date, status)
where status in ('released', 'in_progress');
create index production_consumptions_order_idx
on public.production_consumptions (production_order_id);
create index material_stock_movements_history_idx
on public.material_stock_movements (material_id, created_at desc);
create index production_wastage_month_idx
on public.production_wastage_records (recorded_at, production_order_id);

create trigger units_of_measure_set_updated_at
before update on public.units_of_measure
for each row execute function public.set_updated_at();

create trigger item_categories_set_updated_at
before update on public.item_categories
for each row execute function public.set_updated_at();

create trigger materials_set_updated_at
before update on public.materials
for each row execute function public.set_updated_at();

create trigger material_batches_set_updated_at
before update on public.material_batches
for each row execute function public.set_updated_at();

create trigger boms_set_updated_at
before update on public.boms
for each row execute function public.set_updated_at();

create trigger production_orders_set_updated_at
before update on public.production_orders
for each row execute function public.set_updated_at();

alter table public.units_of_measure enable row level security;
alter table public.item_categories enable row level security;
alter table public.materials enable row level security;
alter table public.material_batches enable row level security;
alter table public.boms enable row level security;
alter table public.bom_items enable row level security;
alter table public.production_orders enable row level security;
alter table public.production_consumptions enable row level security;
alter table public.material_stock_movements enable row level security;
alter table public.production_wastage_records enable row level security;
alter table public.material_stocktake_items enable row level security;

revoke all on public.units_of_measure from anon, authenticated;
revoke all on public.item_categories from anon, authenticated;
revoke all on public.materials from anon, authenticated;
revoke all on public.material_batches from anon, authenticated;
revoke all on public.boms from anon, authenticated;
revoke all on public.bom_items from anon, authenticated;
revoke all on public.production_orders from anon, authenticated;
revoke all on public.production_consumptions from anon, authenticated;
revoke all on public.material_stock_movements from anon, authenticated;
revoke all on public.production_wastage_records from anon, authenticated;
revoke all on public.material_stocktake_items from anon, authenticated;

grant all on public.units_of_measure to service_role;
grant all on public.item_categories to service_role;
grant all on public.materials to service_role;
grant all on public.material_batches to service_role;
grant all on public.boms to service_role;
grant all on public.bom_items to service_role;
grant all on public.production_orders to service_role;
grant all on public.production_consumptions to service_role;
grant all on public.material_stock_movements to service_role;
grant all on public.production_wastage_records to service_role;
grant all on public.material_stocktake_items to service_role;
