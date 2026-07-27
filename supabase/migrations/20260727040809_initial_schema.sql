create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'cashier', 'warehouse');
create type public.product_unit as enum ('kg', 'qua', 'thung');
create type public.customer_type as enum ('retail', 'wholesale');
create type public.purchase_order_status as enum ('draft', 'ordered', 'received', 'cancelled');
create type public.ripeness_level as enum ('xanh', 'gan_chin', 'chin');
create type public.sales_channel as enum ('pos', 'online');
create type public.sales_order_status as enum (
  'draft', 'confirmed', 'delivering', 'completed', 'returned', 'cancelled'
);
create type public.payment_method as enum ('cash', 'transfer', 'qr', 'cod', 'debt');
create type public.stock_movement_type as enum (
  'purchase_in', 'sale_out', 'return_in', 'wastage_out',
  'adjust_in', 'adjust_out', 'supplier_return_out'
);
create type public.wastage_reason as enum ('hu', 'dap', 'mat', 'khac');
create type public.stocktake_status as enum ('open', 'closed');
create type public.cash_transaction_type as enum ('thu', 'chi');
create type public.cash_account as enum ('cash', 'bank');
create type public.cash_category as enum (
  'ban_hang', 'mua_hang', 'mat_bang', 'nhan_cong', 'van_chuyen', 'khac'
);
create type public.party_type as enum ('supplier', 'customer');
create type public.debt_status as enum ('unpaid', 'partial', 'paid', 'overdue');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  role public.app_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (char_length(trim(sku)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  unit public.product_unit not null,
  category text not null,
  sale_price bigint not null check (sale_price >= 0),
  wholesale_price bigint not null check (wholesale_price >= 0),
  min_stock_alert numeric(14, 2) not null default 0 check (min_stock_alert >= 0),
  wastage_norm_percent numeric(5, 2) not null default 0
    check (wastage_norm_percent >= 0 and wastage_norm_percent <= 100),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  phone text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  phone text unique,
  type public.customer_type not null default 'retail',
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers (id),
  status public.purchase_order_status not null default 'draft',
  order_date date not null default current_date,
  expected_date date,
  note text,
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expected_date is null or expected_date >= order_date)
);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  qty numeric(14, 2) not null check (qty > 0),
  unit_cost bigint not null check (unit_cost >= 0),
  created_at timestamptz not null default now(),
  unique (purchase_order_id, product_id)
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  purchase_order_id uuid references public.purchase_orders (id),
  batch_code text not null unique check (char_length(trim(batch_code)) > 0),
  received_date date not null,
  expiry_date date not null,
  ripeness public.ripeness_level not null,
  unit_cost bigint not null check (unit_cost >= 0),
  qty_received numeric(14, 2) not null check (qty_received > 0),
  qty_remaining numeric(14, 2) not null check (qty_remaining >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expiry_date >= received_date),
  check (qty_remaining <= qty_received)
);

create table public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_id uuid references public.customers (id),
  channel public.sales_channel not null default 'pos',
  status public.sales_order_status not null default 'draft',
  payment_method public.payment_method not null,
  delivery_address text,
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null default 0 check (total >= 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (paid_amount <= total),
  check (channel = 'pos' or nullif(trim(delivery_address), '') is not null)
);

create table public.sales_order_items (
  id uuid primary key default gen_random_uuid(),
  sales_order_id uuid not null references public.sales_orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  batch_id uuid not null references public.batches (id),
  qty numeric(14, 2) not null check (qty > 0),
  unit_price bigint not null check (unit_price >= 0),
  unit_cost bigint not null check (unit_cost >= 0),
  created_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  batch_id uuid not null references public.batches (id),
  type public.stock_movement_type not null,
  qty numeric(14, 2) not null check (qty > 0),
  reason text,
  ref_table text,
  ref_id uuid,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.wastage_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  batch_id uuid not null references public.batches (id),
  qty numeric(14, 2) not null check (qty > 0),
  reason public.wastage_reason not null,
  note text,
  recorded_by uuid not null references public.profiles (id),
  recorded_at timestamptz not null default now()
);

create table public.stocktakes (
  id uuid primary key default gen_random_uuid(),
  period date not null,
  stocktake_date date not null,
  status public.stocktake_status not null default 'open',
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (period),
  check (period = date_trunc('month', period)::date)
);

create table public.stocktake_items (
  id uuid primary key default gen_random_uuid(),
  stocktake_id uuid not null references public.stocktakes (id) on delete cascade,
  product_id uuid not null references public.products (id),
  system_qty numeric(14, 2) not null check (system_qty >= 0),
  counted_qty numeric(14, 2) not null check (counted_qty >= 0),
  variance numeric(14, 2) generated always as (counted_qty - system_qty) stored,
  created_at timestamptz not null default now(),
  unique (stocktake_id, product_id)
);

create table public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  type public.cash_transaction_type not null,
  account public.cash_account not null,
  amount bigint not null check (amount > 0),
  category public.cash_category not null,
  ref_table text,
  ref_id uuid,
  note text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  party_type public.party_type not null,
  party_id uuid not null,
  ref_table text not null check (ref_table in ('sales_orders', 'purchase_orders')),
  ref_id uuid not null,
  original_amount bigint not null check (original_amount > 0),
  remaining_amount bigint not null check (remaining_amount >= 0),
  due_date date,
  status public.debt_status not null default 'unpaid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (remaining_amount <= original_amount)
);

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts (id),
  amount bigint not null check (amount > 0),
  payment_method public.payment_method not null check (payment_method <> 'debt'),
  paid_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id),
  action text not null,
  table_name text not null,
  record_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'Bơ Store',
  expiry_alert_days integer not null default 2 check (expiry_alert_days >= 0),
  loyalty_amount_per_point bigint not null default 10000 check (loyalty_amount_per_point > 0),
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (true);

create index batches_fefo_idx
  on public.batches (product_id, expiry_date, received_date)
  where qty_remaining > 0;
create index batches_expiry_idx on public.batches (expiry_date) where qty_remaining > 0;
create index stock_movements_product_created_idx
  on public.stock_movements (product_id, created_at);
create index stock_movements_batch_created_idx
  on public.stock_movements (batch_id, created_at);
create index sales_orders_created_idx on public.sales_orders (created_at desc);
create index sales_orders_customer_idx on public.sales_orders (customer_id, created_at desc);
create index purchase_orders_supplier_idx on public.purchase_orders (supplier_id, order_date desc);
create index wastage_records_month_idx on public.wastage_records (recorded_at, product_id);
create index cash_transactions_account_created_idx
  on public.cash_transactions (account, created_at desc);
create index debts_open_idx
  on public.debts (party_type, due_date)
  where status in ('unpaid', 'partial', 'overdue');
create index debt_payments_debt_idx on public.debt_payments (debt_id, paid_at);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();
create trigger suppliers_set_updated_at before update on public.suppliers
for each row execute function public.set_updated_at();
create trigger customers_set_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger purchase_orders_set_updated_at before update on public.purchase_orders
for each row execute function public.set_updated_at();
create trigger batches_set_updated_at before update on public.batches
for each row execute function public.set_updated_at();
create trigger sales_orders_set_updated_at before update on public.sales_orders
for each row execute function public.set_updated_at();
create trigger stocktakes_set_updated_at before update on public.stocktakes
for each row execute function public.set_updated_at();
create trigger debts_set_updated_at before update on public.debts
for each row execute function public.set_updated_at();
create trigger app_settings_set_updated_at before update on public.app_settings
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.suppliers enable row level security;
alter table public.customers enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;
alter table public.batches enable row level security;
alter table public.sales_orders enable row level security;
alter table public.sales_order_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.wastage_records enable row level security;
alter table public.stocktakes enable row level security;
alter table public.stocktake_items enable row level security;
alter table public.cash_transactions enable row level security;
alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

create policy "users can read own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles to authenticated;
grant all on all tables in schema public to service_role;
grant usage on schema public to service_role;
grant usage on all sequences in schema public to service_role;

revoke execute on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.set_updated_at() to service_role;
