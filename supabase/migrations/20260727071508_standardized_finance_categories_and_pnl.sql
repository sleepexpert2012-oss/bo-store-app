create type public.pnl_section as enum (
  'revenue', 'cogs', 'operating_expense', 'other_income', 'other_expense', 'non_pnl'
);

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z]{2,4}-[A-Z0-9]{2,4}-[0-9]{3}$'),
  name text not null check (char_length(trim(name)) > 0),
  transaction_type public.cash_transaction_type not null,
  pnl_section public.pnl_section not null,
  description text,
  sort_order integer not null default 100,
  is_system boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.finance_categories
  (code, name, transaction_type, pnl_section, description, sort_order)
values
  ('DT-BH-001', 'Doanh thu bán lẻ', 'thu', 'revenue', 'Doanh thu từ POS và đơn bán lẻ', 10),
  ('DT-BH-002', 'Doanh thu bán sỉ', 'thu', 'revenue', 'Doanh thu khách hàng sỉ', 20),
  ('DT-KH-001', 'Thu nhập khác', 'thu', 'other_income', 'Khoản thu ngoài hoạt động bán hàng chính', 90),
  ('TS-HTK-001', 'Mua nguyên vật liệu nhập kho', 'chi', 'non_pnl', 'Tăng hàng tồn kho; chỉ vào giá vốn khi bán theo BOM', 100),
  ('CP-MB-001', 'Phí thuê mặt bằng', 'chi', 'operating_expense', 'Tiền thuê cửa hàng, kho hoặc quầy bán', 110),
  ('CP-NS-001', 'Lương và nhân công', 'chi', 'operating_expense', 'Lương, phụ cấp và chi phí nhân sự', 120),
  ('CP-DN-001', 'Chi phí điện', 'chi', 'operating_expense', 'Tiền điện vận hành', 130),
  ('CP-DN-002', 'Chi phí nước', 'chi', 'operating_expense', 'Tiền nước vận hành', 140),
  ('CP-VC-001', 'Phí vận chuyển', 'chi', 'operating_expense', 'Giao nhận và vận chuyển hàng', 150),
  ('CP-MKT-001', 'Chi phí marketing', 'chi', 'operating_expense', 'Quảng cáo, khuyến mại và truyền thông', 160),
  ('CP-CC-001', 'Công cụ dụng cụ nhỏ', 'chi', 'operating_expense', 'Dụng cụ ghi nhận thẳng vào chi phí', 170),
  ('CP-KH-001', 'Khấu hao tài sản', 'chi', 'operating_expense', 'Khấu hao máy móc và thiết bị', 180),
  ('CP-KH-002', 'Chi phí khác', 'chi', 'other_expense', 'Khoản chi bất thường ngoài vận hành chính', 190),
  ('TS-TSC-001', 'Mua tài sản cố định', 'chi', 'non_pnl', 'Ghi tăng tài sản; không đưa toàn bộ vào P&L kỳ mua', 200),
  ('TC-VAY-001', 'Thu tiền vay', 'thu', 'non_pnl', 'Khoản vay nhận về, không phải doanh thu', 210),
  ('TC-VAY-002', 'Trả gốc vay', 'chi', 'non_pnl', 'Hoàn trả nợ gốc, không phải chi phí P&L', 220);

alter table public.cash_transactions
add column finance_category_id uuid references public.finance_categories(id);

update public.cash_transactions ct
set finance_category_id = fc.id
from public.finance_categories fc
where fc.code = case
  when ct.type = 'thu' and ct.category = 'ban_hang' then 'DT-BH-001'
  when ct.type = 'chi' and ct.category = 'mua_hang' then 'TS-HTK-001'
  when ct.type = 'chi' and ct.category = 'mat_bang' then 'CP-MB-001'
  when ct.type = 'chi' and ct.category = 'nhan_cong' then 'CP-NS-001'
  when ct.type = 'chi' and ct.category = 'van_chuyen' then 'CP-VC-001'
  else 'CP-KH-002'
end;

alter table public.cash_transactions
alter column finance_category_id set not null;

create index finance_categories_picker_idx
on public.finance_categories (transaction_type, sort_order)
where is_active;

create index cash_transactions_pnl_idx
on public.cash_transactions (finance_category_id, created_at desc);

create trigger finance_categories_set_updated_at
before update on public.finance_categories
for each row execute function public.set_updated_at();

alter table public.finance_categories enable row level security;
revoke all on public.finance_categories from anon, authenticated;
grant all on public.finance_categories to service_role;

comment on column public.cash_transactions.category is
  'Trường enum cũ, giữ để tương thích. Báo cáo P&L dùng finance_category_id.';
