create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  bank_code text not null,
  bank_bin text not null check (bank_bin ~ '^[0-9]{6}$'),
  account_number text not null check (account_number ~ '^[0-9]{6,19}$'),
  account_name text not null,
  account_type text not null default 'business'
    check (account_type in ('personal', 'business')),
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bank_code, account_number)
);

create unique index bank_accounts_one_default_idx
  on public.bank_accounts (is_default)
  where is_default and is_active;

create index bank_accounts_active_idx
  on public.bank_accounts (created_at desc)
  where is_active;

create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  sales_order_id uuid not null references public.sales_orders(id) on delete restrict,
  bank_account_id uuid references public.bank_accounts(id) on delete restrict,
  method text not null check (method in ('cash', 'bank_transfer', 'vietqr')),
  provider text,
  provider_order_id text,
  amount numeric(14,2) not null check (amount >= 0),
  transfer_content text,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'expired', 'failed', 'cancelled')),
  expires_at timestamptz,
  paid_at timestamptz,
  provider_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_order_id),
  unique (provider, provider_transaction_id)
);

create index payment_requests_order_idx
  on public.payment_requests (sales_order_id, created_at desc);

create index payment_requests_pending_idx
  on public.payment_requests (created_at)
  where status = 'pending';

create table public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  payload jsonb not null,
  signature_valid boolean not null default false,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

alter table public.bank_accounts enable row level security;
alter table public.payment_requests enable row level security;
alter table public.payment_webhook_events enable row level security;

revoke all on public.bank_accounts from anon, authenticated;
revoke all on public.payment_requests from anon, authenticated;
revoke all on public.payment_webhook_events from anon, authenticated;

grant all on public.bank_accounts to service_role;
grant all on public.payment_requests to service_role;
grant all on public.payment_webhook_events to service_role;

comment on table public.bank_accounts is
  'Tài khoản nhận tiền. Không lưu API key, webhook secret hoặc thông tin đăng nhập ngân hàng.';
comment on table public.payment_webhook_events is
  'Sự kiện thanh toán thô để đối soát bất biến và chống xử lý trùng.';
