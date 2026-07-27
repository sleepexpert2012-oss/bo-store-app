insert into public.finance_categories (
  code, name, transaction_type, pnl_section, description, sort_order
)
values
  ('TC-CN-001', 'Thu công nợ khách hàng', 'thu', 'non_pnl', 'Thu hồi khoản phải thu đã ghi nhận trước đó', 220),
  ('TC-CN-002', 'Trả công nợ nhà cung cấp', 'chi', 'non_pnl', 'Thanh toán khoản phải trả đã ghi nhận trước đó', 230),
  ('DT-HT-001', 'Hoàn tiền bán hàng', 'chi', 'revenue', 'Khoản giảm trừ doanh thu từ đơn hoàn/trả', 30)
on conflict (code) do update
set name = excluded.name,
    transaction_type = excluded.transaction_type,
    pnl_section = excluded.pnl_section,
    description = excluded.description,
    sort_order = excluded.sort_order,
    is_active = true;

create table public.sales_returns (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  sales_order_id uuid not null references public.sales_orders(id),
  refund_method public.payment_method not null
    check (refund_method in ('cash', 'transfer', 'qr', 'debt')),
  refund_amount bigint not null check (refund_amount > 0),
  reason text not null check (char_length(trim(reason)) > 0),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.sales_return_items (
  id uuid primary key default gen_random_uuid(),
  sales_return_id uuid not null references public.sales_returns(id) on delete cascade,
  sales_order_item_id uuid not null references public.sales_order_items(id),
  qty numeric(14, 2) not null check (qty > 0),
  disposition text not null default 'wastage'
    check (disposition = 'wastage'),
  created_at timestamptz not null default now(),
  unique (sales_return_id, sales_order_item_id)
);

create index sales_returns_order_idx on public.sales_returns(sales_order_id, created_at);
create index sales_return_items_order_item_idx on public.sales_return_items(sales_order_item_id);

alter table public.sales_returns enable row level security;
alter table public.sales_return_items enable row level security;
revoke all on public.sales_returns from anon, authenticated;
revoke all on public.sales_return_items from anon, authenticated;
grant all on public.sales_returns to service_role;
grant all on public.sales_return_items to service_role;

create or replace function public.pay_debt(
  p_request_id uuid,
  p_debt_id uuid,
  p_amount bigint,
  p_payment_method public.payment_method
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_role public.app_role;
  v_debt public.debts%rowtype;
  v_existing public.debt_payments%rowtype;
  v_payment_id uuid;
  v_remaining bigint;
  v_finance_category_id uuid;
begin
  select role into v_role
  from public.profiles
  where id = v_user_id and is_active;
  if v_role is null or v_role not in ('admin', 'cashier') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền thanh toán công nợ.';
  end if;

  select * into v_existing
  from public.debt_payments
  where id = p_request_id;
  if found then
    return jsonb_build_object('id', v_existing.id, 'already_paid', true, 'amount', v_existing.amount);
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception using errcode = '22023', message = 'Số tiền thanh toán phải lớn hơn 0.';
  end if;
  if p_payment_method not in ('cash', 'transfer', 'qr') then
    raise exception using errcode = '22023', message = 'Phương thức thanh toán công nợ không hợp lệ.';
  end if;

  select * into v_debt
  from public.debts
  where id = p_debt_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Không tìm thấy khoản công nợ.';
  end if;
  if v_debt.remaining_amount = 0 or v_debt.status = 'paid' then
    return jsonb_build_object('id', v_debt.id, 'already_paid', true, 'remaining_amount', 0);
  end if;
  if p_amount > v_debt.remaining_amount then
    raise exception using errcode = '22023', message = 'Số tiền thanh toán vượt dư nợ.';
  end if;

  v_payment_id := p_request_id;
  insert into public.debt_payments (
    id, debt_id, amount, payment_method, created_by
  )
  values (
    v_payment_id, v_debt.id, p_amount, p_payment_method, v_user_id
  );

  v_remaining := v_debt.remaining_amount - p_amount;
  update public.debts
  set remaining_amount = v_remaining,
      status = case when v_remaining = 0 then 'paid'::public.debt_status
                    else 'partial'::public.debt_status end
  where id = v_debt.id;

  select id into v_finance_category_id
  from public.finance_categories
  where code = case when v_debt.party_type = 'customer' then 'TC-CN-001' else 'TC-CN-002' end
    and is_active;

  insert into public.cash_transactions (
    type, account, amount, category, finance_category_id,
    ref_table, ref_id, note, created_by
  )
  values (
    case when v_debt.party_type = 'customer' then 'thu'::public.cash_transaction_type
         else 'chi'::public.cash_transaction_type end,
    case when p_payment_method = 'cash' then 'cash'::public.cash_account
         else 'bank'::public.cash_account end,
    p_amount,
    case when v_debt.party_type = 'customer' then 'ban_hang'::public.cash_category
         else 'mua_hang'::public.cash_category end,
    v_finance_category_id, 'debts', v_debt.id,
    case when v_debt.party_type = 'customer' then 'Thu công nợ khách hàng'
         else 'Trả công nợ nhà cung cấp' end,
    v_user_id
  );

  insert into public.audit_logs (
    user_id, action, table_name, record_id, before, after
  )
  values (
    v_user_id, 'debt.paid', 'debts', v_debt.id,
    jsonb_build_object('remaining_amount', v_debt.remaining_amount),
    jsonb_build_object('payment_amount', p_amount, 'remaining_amount', v_remaining)
  );

  return jsonb_build_object(
    'id', v_payment_id,
    'already_paid', false,
    'amount', p_amount,
    'remaining_amount', v_remaining,
    'status', case when v_remaining = 0 then 'paid' else 'partial' end
  );
end;
$$;

create or replace function public.return_sales_order(
  p_request_id uuid,
  p_sales_order_id uuid,
  p_refund_method public.payment_method,
  p_reason text,
  p_lines jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_role public.app_role;
  v_order public.sales_orders%rowtype;
  v_existing public.sales_returns%rowtype;
  v_line record;
  v_item public.sales_order_items%rowtype;
  v_return_id uuid := p_request_id;
  v_line_count integer;
  v_unique_count integer;
  v_order_gross bigint;
  v_return_gross numeric := 0;
  v_refund_amount bigint;
  v_previous_refunds bigint;
  v_previous_qty numeric;
  v_total_order_qty numeric;
  v_total_returned_qty numeric;
  v_debt public.debts%rowtype;
  v_finance_category_id uuid;
begin
  select role into v_role
  from public.profiles
  where id = v_user_id and is_active;
  if v_role is null or v_role not in ('admin', 'cashier') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền hoàn trả đơn bán.';
  end if;

  select * into v_existing
  from public.sales_returns
  where request_id = p_request_id;
  if found then
    return jsonb_build_object(
      'id', v_existing.id, 'already_returned', true,
      'refund_amount', v_existing.refund_amount
    );
  end if;

  if nullif(trim(p_reason), '') is null then
    raise exception using errcode = '22023', message = 'Lý do hoàn trả là bắt buộc.';
  end if;
  if p_refund_method not in ('cash', 'transfer', 'qr', 'debt') then
    raise exception using errcode = '22023', message = 'Phương thức hoàn tiền không hợp lệ.';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception using errcode = '22023', message = 'Phải chọn ít nhất một dòng trả.';
  end if;

  select * into v_order
  from public.sales_orders
  where id = p_sales_order_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Không tìm thấy đơn bán.';
  end if;
  if v_order.status not in ('completed', 'returned') then
    raise exception using errcode = '22023', message = 'Chỉ đơn đã hoàn tất mới được hoàn trả.';
  end if;

  select count(*), count(distinct sales_order_item_id)
  into v_line_count, v_unique_count
  from jsonb_to_recordset(p_lines)
    as line(sales_order_item_id uuid, qty numeric);
  if v_line_count <> v_unique_count then
    raise exception using errcode = '22023', message = 'Dòng trả hàng bị lặp.';
  end if;

  select coalesce(sum(qty * unit_price), 0), coalesce(sum(qty), 0)
  into v_order_gross, v_total_order_qty
  from public.sales_order_items
  where sales_order_id = v_order.id;

  for v_line in
    select *
    from jsonb_to_recordset(p_lines)
      as line(sales_order_item_id uuid, qty numeric)
  loop
    select * into v_item
    from public.sales_order_items
    where id = v_line.sales_order_item_id
      and sales_order_id = v_order.id;
    if not found then
      raise exception using errcode = '23503', message = 'Dòng trả không thuộc đơn bán.';
    end if;
    if v_line.qty is null or v_line.qty <= 0 or trunc(v_line.qty) <> v_line.qty then
      raise exception using errcode = '22023', message = 'Số lượng trả phải là số nguyên lớn hơn 0.';
    end if;

    select coalesce(sum(sri.qty), 0) into v_previous_qty
    from public.sales_return_items sri
    join public.sales_returns sr on sr.id = sri.sales_return_id
    where sr.sales_order_id = v_order.id
      and sri.sales_order_item_id = v_item.id;
    if v_previous_qty + v_line.qty > v_item.qty then
      raise exception using errcode = '22023', message = 'Số lượng trả vượt số lượng đã bán.';
    end if;
    v_return_gross := v_return_gross + v_line.qty * v_item.unit_price;
  end loop;

  v_refund_amount := round(v_order.total * v_return_gross / nullif(v_order_gross, 0));
  if v_refund_amount <= 0 then
    raise exception using errcode = '22023', message = 'Giá trị hoàn tiền không hợp lệ.';
  end if;

  select coalesce(sum(refund_amount), 0) into v_previous_refunds
  from public.sales_returns
  where sales_order_id = v_order.id;
  if v_previous_refunds + v_refund_amount > v_order.total then
    raise exception using errcode = '22023', message = 'Tổng hoàn tiền vượt giá trị đơn.';
  end if;

  if p_refund_method = 'debt' then
    select * into v_debt
    from public.debts
    where ref_table = 'sales_orders' and ref_id = v_order.id
      and party_type = 'customer' and remaining_amount > 0
    for update;
    if not found or v_refund_amount > v_debt.remaining_amount then
      raise exception using errcode = '22023', message = 'Dư nợ không đủ để cấn trừ khoản hoàn.';
    end if;
    update public.debts
    set remaining_amount = remaining_amount - v_refund_amount,
        status = case when remaining_amount - v_refund_amount = 0 then 'paid'::public.debt_status
                      else 'partial'::public.debt_status end
    where id = v_debt.id;
  else
    if v_previous_refunds + v_refund_amount > v_order.paid_amount then
      raise exception using errcode = '22023', message = 'Số tiền đã thu không đủ để hoàn bằng tiền.';
    end if;
  end if;

  insert into public.sales_returns (
    id, request_id, sales_order_id, refund_method, refund_amount, reason, created_by
  )
  values (
    v_return_id, p_request_id, v_order.id, p_refund_method,
    v_refund_amount, trim(p_reason), v_user_id
  );

  for v_line in
    select *
    from jsonb_to_recordset(p_lines)
      as line(sales_order_item_id uuid, qty numeric)
  loop
    insert into public.sales_return_items (
      sales_return_id, sales_order_item_id, qty, disposition
    )
    values (v_return_id, v_line.sales_order_item_id, v_line.qty, 'wastage');
  end loop;

  if p_refund_method <> 'debt' then
    select id into v_finance_category_id
    from public.finance_categories
    where code = 'DT-HT-001' and is_active;
    insert into public.cash_transactions (
      type, account, amount, category, finance_category_id,
      ref_table, ref_id, note, created_by
    )
    values (
      'chi',
      case when p_refund_method = 'cash' then 'cash'::public.cash_account
           else 'bank'::public.cash_account end,
      v_refund_amount, 'khac', v_finance_category_id,
      'sales_returns', v_return_id, 'Hoàn tiền ' || v_order.code, v_user_id
    );
  end if;

  select coalesce(sum(sri.qty), 0) into v_total_returned_qty
  from public.sales_return_items sri
  join public.sales_returns sr on sr.id = sri.sales_return_id
  where sr.sales_order_id = v_order.id;

  if v_total_returned_qty = v_total_order_qty then
    update public.sales_orders set status = 'returned' where id = v_order.id;
  end if;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'sales_order.returned', 'sales_returns', v_return_id,
    jsonb_build_object(
      'sales_order_id', v_order.id,
      'refund_amount', v_refund_amount,
      'refund_method', p_refund_method,
      'inventory_restored', false
    )
  );

  return jsonb_build_object(
    'id', v_return_id,
    'already_returned', false,
    'refund_amount', v_refund_amount,
    'inventory_restored', false,
    'order_status', case when v_total_returned_qty = v_total_order_qty then 'returned' else 'completed' end
  );
end;
$$;

revoke all on function public.pay_debt(uuid, uuid, bigint, public.payment_method)
from public, anon, authenticated;
grant execute on function public.pay_debt(uuid, uuid, bigint, public.payment_method)
to authenticated, service_role;

revoke all on function public.return_sales_order(uuid, uuid, public.payment_method, text, jsonb)
from public, anon, authenticated;
grant execute on function public.return_sales_order(uuid, uuid, public.payment_method, text, jsonb)
to authenticated, service_role;

comment on function public.pay_debt(uuid, uuid, bigint, public.payment_method) is
  'Thu/trả công nợ nguyên tử; settlement dùng mã non-P&L để không ghi trùng doanh thu/chi phí.';
comment on function public.return_sales_order(uuid, uuid, public.payment_method, text, jsonb) is
  'Hoàn trả từ đơn gốc; ly pha theo đơn không hoàn nguyên vật liệu, chỉ giảm doanh thu/công nợ và ghi audit.';
