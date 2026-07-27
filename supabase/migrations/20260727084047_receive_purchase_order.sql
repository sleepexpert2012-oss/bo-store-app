alter table public.purchase_orders
add column code text;

update public.purchase_orders
set code = 'PO-' || upper(substr(replace(id::text, '-', ''), 1, 12))
where code is null;

alter table public.purchase_orders
alter column code set not null;

alter table public.purchase_orders
add constraint purchase_orders_code_key unique (code);

alter table public.purchase_order_items
add column accepted_qty numeric(14, 2) not null default 0 check (accepted_qty >= 0),
add column rejected_qty numeric(14, 2) not null default 0 check (rejected_qty >= 0),
add constraint purchase_order_items_received_qty_check
  check (accepted_qty + rejected_qty <= qty);

create or replace function public.create_purchase_order(
  p_code text,
  p_supplier_id uuid,
  p_expected_date date,
  p_note text,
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
  v_order_id uuid;
  v_line record;
  v_line_count integer;
  v_total bigint := 0;
begin
  select role
  into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role not in ('admin', 'warehouse') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền tạo đơn mua.';
  end if;

  if nullif(trim(p_code), '') is null then
    raise exception using errcode = '22023', message = 'Mã đơn mua là bắt buộc.';
  end if;

  if p_expected_date is not null and p_expected_date < current_date then
    raise exception using errcode = '22023', message = 'Ngày dự kiến nhận không được trước ngày đặt.';
  end if;

  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception using errcode = '22023', message = 'Đơn mua phải có ít nhất một dòng.';
  end if;

  if not exists (
    select 1 from public.suppliers
    where id = p_supplier_id and is_active
  ) then
    raise exception using errcode = '23503', message = 'Nhà cung cấp không tồn tại hoặc đã ngừng hoạt động.';
  end if;

  select count(*), count(distinct material_id)
  into v_line_count, v_total
  from jsonb_to_recordset(p_lines) as line(material_id uuid, qty numeric, unit_cost bigint);

  if v_line_count <> v_total then
    raise exception using errcode = '22023', message = 'Một vật tư không được lặp lại trong cùng đơn mua.';
  end if;

  insert into public.purchase_orders (
    code, supplier_id, status, order_date, expected_date, note, created_by
  )
  values (
    upper(trim(p_code)), p_supplier_id, 'ordered', current_date, p_expected_date,
    nullif(trim(p_note), ''), v_user_id
  )
  returning id into v_order_id;

  v_total := 0;
  for v_line in
    select *
    from jsonb_to_recordset(p_lines)
      as line(material_id uuid, qty numeric, unit_cost bigint)
  loop
    if v_line.qty is null or v_line.qty <= 0
      or v_line.unit_cost is null or v_line.unit_cost < 0 then
      raise exception using errcode = '22023', message = 'Số lượng và đơn giá dòng mua không hợp lệ.';
    end if;

    if not exists (
      select 1 from public.materials
      where id = v_line.material_id and is_active
    ) then
      raise exception using errcode = '23503', message = 'Vật tư không tồn tại hoặc đã ngừng hoạt động.';
    end if;

    insert into public.purchase_order_items (
      purchase_order_id, material_id, qty, unit_cost
    )
    values (
      v_order_id, v_line.material_id, v_line.qty, v_line.unit_cost
    );

    v_total := v_total + round(v_line.qty * v_line.unit_cost);
  end loop;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'purchase_order.created', 'purchase_orders', v_order_id,
    jsonb_build_object('code', upper(trim(p_code)), 'total', v_total)
  );

  return jsonb_build_object(
    'id', v_order_id,
    'code', upper(trim(p_code)),
    'status', 'ordered',
    'total', v_total
  );
end;
$$;

create or replace function public.receive_purchase_order(
  p_purchase_order_id uuid,
  p_received_date date,
  p_payment_method public.payment_method,
  p_paid_amount bigint,
  p_due_date date,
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
  v_order public.purchase_orders%rowtype;
  v_order_item public.purchase_order_items%rowtype;
  v_material public.materials%rowtype;
  v_input record;
  v_batch_id uuid;
  v_total bigint := 0;
  v_remaining bigint;
  v_expected_lines integer;
  v_received_lines integer;
  v_finance_category_id uuid;
begin
  select role
  into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role not in ('admin', 'warehouse') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền nhận đơn mua.';
  end if;

  select *
  into v_order
  from public.purchase_orders
  where id = p_purchase_order_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Không tìm thấy đơn mua.';
  end if;

  if v_order.status = 'received' then
    return jsonb_build_object(
      'id', v_order.id,
      'code', v_order.code,
      'status', 'received',
      'already_received', true,
      'paid_amount', v_order.paid_amount
    );
  end if;

  if v_order.status <> 'ordered' then
    raise exception using errcode = '22023', message = 'Chỉ đơn đã đặt mới được nhận hàng.';
  end if;

  if p_received_date is null or p_received_date > current_date then
    raise exception using errcode = '22023', message = 'Ngày nhận hàng không hợp lệ.';
  end if;

  if p_payment_method not in ('cash', 'transfer', 'debt') then
    raise exception using errcode = '22023', message = 'Thanh toán nhập hàng chỉ hỗ trợ tiền mặt, chuyển khoản hoặc công nợ.';
  end if;

  if p_paid_amount is null or p_paid_amount < 0 then
    raise exception using errcode = '22023', message = 'Số tiền đã trả không hợp lệ.';
  end if;

  if p_payment_method = 'debt' and p_paid_amount <> 0 then
    raise exception using errcode = '22023', message = 'Đơn ghi công nợ phải có số tiền đã trả bằng 0.';
  end if;

  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception using errcode = '22023', message = 'Chi tiết nhận hàng là bắt buộc.';
  end if;

  select count(*)
  into v_expected_lines
  from public.purchase_order_items
  where purchase_order_id = v_order.id;

  select count(*), count(distinct purchase_order_item_id)
  into v_received_lines, v_expected_lines
  from jsonb_to_recordset(p_lines)
    as line(purchase_order_item_id uuid, accepted_qty numeric, rejected_qty numeric);

  if v_received_lines <> v_expected_lines then
    raise exception using errcode = '22023', message = 'Chi tiết nhận hàng bị lặp dòng.';
  end if;

  select count(*)
  into v_expected_lines
  from public.purchase_order_items
  where purchase_order_id = v_order.id;

  if v_received_lines <> v_expected_lines then
    raise exception using errcode = '22023', message = 'Phải xác nhận đủ tất cả dòng của đơn mua.';
  end if;

  for v_input in
    select *
    from jsonb_to_recordset(p_lines) as line(
      purchase_order_item_id uuid,
      accepted_qty numeric,
      rejected_qty numeric,
      batch_code text,
      expiry_date date,
      ripeness public.ripeness_level
    )
  loop
    select *
    into v_order_item
    from public.purchase_order_items
    where id = v_input.purchase_order_item_id
      and purchase_order_id = v_order.id
    for update;

    if not found or v_order_item.material_id is null then
      raise exception using errcode = '23503', message = 'Dòng nhận hàng không thuộc đơn mua.';
    end if;

    if v_input.accepted_qty is null or v_input.rejected_qty is null
      or v_input.accepted_qty < 0 or v_input.rejected_qty < 0
      or v_input.accepted_qty + v_input.rejected_qty <> v_order_item.qty then
      raise exception using errcode = '22023', message = 'Số đạt cộng số từ chối phải bằng số lượng đặt.';
    end if;

    select *
    into v_material
    from public.materials
    where id = v_order_item.material_id and is_active;

    if not found then
      raise exception using errcode = '23503', message = 'Vật tư nhận hàng không còn hoạt động.';
    end if;

    if v_input.accepted_qty > 0 then
      if nullif(trim(v_input.batch_code), '') is null then
        raise exception using errcode = '22023', message = 'Mã lô là bắt buộc cho số lượng đạt.';
      end if;

      if v_material.requires_expiry and v_input.expiry_date is null then
        raise exception using errcode = '22023', message = 'Vật tư này bắt buộc có hạn dùng.';
      end if;

      if v_input.expiry_date is not null and v_input.expiry_date < p_received_date then
        raise exception using errcode = '22023', message = 'Hạn dùng không được trước ngày nhận.';
      end if;

      if v_material.tracks_ripeness and v_input.ripeness is null then
        raise exception using errcode = '22023', message = 'Vật tư này bắt buộc theo dõi độ chín.';
      end if;

      insert into public.material_batches (
        material_id, purchase_order_id, batch_code, received_date, expiry_date,
        ripeness, unit_cost, qty_received, qty_remaining
      )
      values (
        v_order_item.material_id, v_order.id, upper(trim(v_input.batch_code)),
        p_received_date, v_input.expiry_date, v_input.ripeness,
        v_order_item.unit_cost, v_input.accepted_qty, v_input.accepted_qty
      )
      returning id into v_batch_id;

      insert into public.material_stock_movements (
        material_id, material_batch_id, type, qty, reason, ref_table, ref_id, created_by
      )
      values (
        v_order_item.material_id, v_batch_id, 'purchase_in', v_input.accepted_qty,
        'Nhận hàng ' || v_order.code, 'purchase_orders', v_order.id, v_user_id
      );

      v_total := v_total + round(v_input.accepted_qty * v_order_item.unit_cost);
    end if;

    update public.purchase_order_items
    set accepted_qty = v_input.accepted_qty,
        rejected_qty = v_input.rejected_qty
    where id = v_order_item.id;
  end loop;

  if p_paid_amount > v_total then
    raise exception using errcode = '22023', message = 'Số tiền đã trả không được vượt giá trị hàng đạt.';
  end if;

  update public.purchase_orders
  set status = 'received',
      paid_amount = p_paid_amount
  where id = v_order.id;

  if p_paid_amount > 0 then
    select id into v_finance_category_id
    from public.finance_categories
    where code = 'TS-HTK-001' and is_active;

    insert into public.cash_transactions (
      type, account, amount, category, finance_category_id,
      ref_table, ref_id, note, created_by
    )
    values (
      'chi',
      case when p_payment_method = 'cash' then 'cash'::public.cash_account else 'bank'::public.cash_account end,
      p_paid_amount, 'mua_hang', v_finance_category_id,
      'purchase_orders', v_order.id, 'Thanh toán nhận hàng ' || v_order.code, v_user_id
    );
  end if;

  v_remaining := v_total - p_paid_amount;
  if v_remaining > 0 then
    insert into public.debts (
      party_type, party_id, ref_table, ref_id, original_amount,
      remaining_amount, due_date, status
    )
    values (
      'supplier', v_order.supplier_id, 'purchase_orders', v_order.id,
      v_remaining, v_remaining, p_due_date, 'unpaid'
    );
  end if;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, before, after
  )
  values (
    v_user_id, 'purchase_order.received', 'purchase_orders', v_order.id,
    jsonb_build_object('status', v_order.status),
    jsonb_build_object(
      'status', 'received',
      'inventory_value', v_total,
      'paid_amount', p_paid_amount,
      'debt_amount', v_remaining
    )
  );

  return jsonb_build_object(
    'id', v_order.id,
    'code', v_order.code,
    'status', 'received',
    'already_received', false,
    'inventory_value', v_total,
    'paid_amount', p_paid_amount,
    'debt_amount', v_remaining
  );
end;
$$;

revoke all on function public.create_purchase_order(text, uuid, date, text, jsonb)
from public, anon, authenticated;
grant execute on function public.create_purchase_order(text, uuid, date, text, jsonb)
to authenticated, service_role;

revoke all on function public.receive_purchase_order(
  uuid, date, public.payment_method, bigint, date, jsonb
) from public, anon, authenticated;
grant execute on function public.receive_purchase_order(
  uuid, date, public.payment_method, bigint, date, jsonb
) to authenticated, service_role;

comment on function public.create_purchase_order(text, uuid, date, text, jsonb) is
  'Tạo đơn mua nguyên vật liệu nguyên tử; chỉ admin và warehouse đang hoạt động.';

comment on function public.receive_purchase_order(
  uuid, date, public.payment_method, bigint, date, jsonb
) is
  'Nhận đủ một đơn mua nguyên tử: lô, purchase_in, tiền đã trả, công nợ và audit.';
