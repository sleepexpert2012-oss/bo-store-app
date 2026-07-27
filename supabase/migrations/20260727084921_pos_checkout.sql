alter type public.material_movement_type add value if not exists 'sale_out';

alter table public.sales_order_items
add column cogs_total bigint not null default 0 check (cogs_total >= 0);

create or replace function public.checkout_pos_order(
  p_code text,
  p_customer_id uuid,
  p_payment_method public.payment_method,
  p_discount bigint,
  p_paid_amount bigint,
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
  v_existing public.sales_orders%rowtype;
  v_order_id uuid;
  v_order_item_id uuid;
  v_product public.products%rowtype;
  v_bom public.boms%rowtype;
  v_line record;
  v_component record;
  v_batch record;
  v_required numeric(14, 4);
  v_needed numeric(14, 4);
  v_take numeric(14, 4);
  v_line_cogs numeric := 0;
  v_total_cogs numeric := 0;
  v_subtotal bigint := 0;
  v_total bigint;
  v_remaining bigint;
  v_line_count integer;
  v_unique_count integer;
  v_finance_category_id uuid;
begin
  select role
  into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role not in ('admin', 'cashier') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền thanh toán POS.';
  end if;

  if nullif(trim(p_code), '') is null then
    raise exception using errcode = '22023', message = 'Mã đơn bán là bắt buộc.';
  end if;

  select *
  into v_existing
  from public.sales_orders
  where code = upper(trim(p_code));

  if found then
    if v_existing.status = 'completed' then
      return jsonb_build_object(
        'id', v_existing.id,
        'code', v_existing.code,
        'status', 'completed',
        'already_completed', true,
        'total', v_existing.total,
        'paid_amount', v_existing.paid_amount
      );
    end if;
    raise exception using errcode = '23505', message = 'Mã đơn đã tồn tại nhưng chưa hoàn tất.';
  end if;

  if p_payment_method not in ('cash', 'transfer', 'qr', 'debt') then
    raise exception using errcode = '22023', message = 'Phương thức thanh toán POS không hợp lệ.';
  end if;

  if p_discount is null or p_discount < 0 or p_paid_amount is null or p_paid_amount < 0 then
    raise exception using errcode = '22023', message = 'Giảm giá hoặc số tiền thanh toán không hợp lệ.';
  end if;

  if p_payment_method = 'debt' and p_customer_id is null then
    raise exception using errcode = '22023', message = 'Bán công nợ bắt buộc chọn khách hàng.';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers where id = p_customer_id and is_active
  ) then
    raise exception using errcode = '23503', message = 'Khách hàng không tồn tại hoặc đã ngừng hoạt động.';
  end if;

  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception using errcode = '22023', message = 'Đơn bán phải có ít nhất một sản phẩm.';
  end if;

  select count(*), count(distinct product_id)
  into v_line_count, v_unique_count
  from jsonb_to_recordset(p_lines) as line(product_id uuid, qty numeric);

  if v_line_count <> v_unique_count then
    raise exception using errcode = '22023', message = 'Một sản phẩm không được lặp trong cùng đơn bán.';
  end if;

  for v_line in
    select *
    from jsonb_to_recordset(p_lines) as line(product_id uuid, qty numeric)
  loop
    if v_line.qty is null or v_line.qty <= 0 or trunc(v_line.qty) <> v_line.qty then
      raise exception using errcode = '22023', message = 'Số ly phải là số nguyên lớn hơn 0.';
    end if;

    select *
    into v_product
    from public.products
    where id = v_line.product_id and is_active;

    if not found then
      raise exception using errcode = '23503', message = 'Sản phẩm không tồn tại hoặc đã ngừng bán.';
    end if;

    if v_product.fulfillment_mode <> 'made_to_order' then
      raise exception using errcode = '22023', message = 'RPC POS hiện chỉ nhận sản phẩm pha theo đơn.';
    end if;

    if v_subtotal > 9223372036854775807 - round(v_product.sale_price * v_line.qty) then
      raise exception using errcode = '22003', message = 'Giá trị đơn vượt giới hạn.';
    end if;
    v_subtotal := v_subtotal + round(v_product.sale_price * v_line.qty);
  end loop;

  if p_discount > v_subtotal then
    raise exception using errcode = '22023', message = 'Giảm giá không được vượt tạm tính.';
  end if;
  v_total := v_subtotal - p_discount;

  if p_payment_method <> 'debt' and p_paid_amount <> v_total then
    raise exception using errcode = '22023', message = 'Đơn thanh toán ngay phải thu đủ số tiền.';
  end if;
  if p_payment_method = 'debt' and p_paid_amount > v_total then
    raise exception using errcode = '22023', message = 'Số tiền đã thu không được vượt giá trị đơn.';
  end if;

  insert into public.sales_orders (
    code, customer_id, channel, status, payment_method, discount,
    total, paid_amount, created_by
  )
  values (
    upper(trim(p_code)), p_customer_id, 'pos', 'draft', p_payment_method,
    p_discount, v_total, p_paid_amount, v_user_id
  )
  returning id into v_order_id;

  for v_line in
    select *
    from jsonb_to_recordset(p_lines) as line(product_id uuid, qty numeric)
  loop
    select *
    into v_product
    from public.products
    where id = v_line.product_id;

    select *
    into v_bom
    from public.boms
    where product_id = v_product.id
      and status = 'active'
      and effective_from <= current_date
    order by effective_from desc, version desc
    limit 1;

    if not found then
      raise exception using errcode = 'P0002', message = 'Sản phẩm chưa có BOM đang hiệu lực: ' || v_product.sku;
    end if;

    insert into public.sales_order_items (
      sales_order_id, product_id, qty, unit_price, unit_cost, cogs_total
    )
    values (
      v_order_id, v_product.id, v_line.qty, v_product.sale_price, 0, 0
    )
    returning id into v_order_item_id;

    v_line_cogs := 0;
    for v_component in
      select bi.material_id, bi.qty, bi.process_wastage_percent, m.name
      from public.bom_items bi
      join public.materials m on m.id = bi.material_id
      where bi.bom_id = v_bom.id
      order by bi.sequence, bi.id
    loop
      v_required := round(
        (v_component.qty / v_bom.output_qty)
        * v_line.qty
        * (1 + v_component.process_wastage_percent / 100),
        4
      );
      v_needed := v_required;

      for v_batch in
        select id, qty_remaining, unit_cost
        from public.material_batches
        where material_id = v_component.material_id
          and qty_remaining > 0
          and (expiry_date is null or expiry_date >= current_date)
        order by expiry_date asc nulls last, received_date asc, id asc
        for update
      loop
        exit when v_needed <= 0;
        v_take := least(v_needed, v_batch.qty_remaining);

        update public.material_batches
        set qty_remaining = qty_remaining - v_take
        where id = v_batch.id;

        insert into public.sales_order_item_consumptions (
          sales_order_item_id, material_id, material_batch_id, qty, unit_cost
        )
        values (
          v_order_item_id, v_component.material_id, v_batch.id, v_take, v_batch.unit_cost
        );

        insert into public.material_stock_movements (
          material_id, material_batch_id, type, qty, reason, ref_table, ref_id, created_by
        )
        values (
          v_component.material_id, v_batch.id, 'sale_out', v_take,
          'Tiêu hao BOM ' || v_product.sku, 'sales_orders', v_order_id, v_user_id
        );

        v_line_cogs := v_line_cogs + (v_take * v_batch.unit_cost);
        v_needed := round(v_needed - v_take, 4);
      end loop;

      if v_needed > 0 then
        raise exception using
          errcode = 'P0001',
          message = 'Không đủ tồn khả dụng cho ' || v_component.name
            || '. Thiếu ' || v_needed::text || '.';
      end if;
    end loop;

    update public.sales_order_items
    set unit_cost = round(v_line_cogs / v_line.qty),
        cogs_total = round(v_line_cogs)
    where id = v_order_item_id;

    v_total_cogs := v_total_cogs + v_line_cogs;
  end loop;

  if p_paid_amount > 0 then
    select id
    into v_finance_category_id
    from public.finance_categories
    where code = 'DT-BH-001' and is_active;

    insert into public.cash_transactions (
      type, account, amount, category, finance_category_id,
      ref_table, ref_id, note, created_by
    )
    values (
      'thu',
      case when p_payment_method = 'cash' then 'cash'::public.cash_account else 'bank'::public.cash_account end,
      p_paid_amount, 'ban_hang', v_finance_category_id,
      'sales_orders', v_order_id, 'Thanh toán ' || upper(trim(p_code)), v_user_id
    );
  end if;

  v_remaining := v_total - p_paid_amount;
  if v_remaining > 0 then
    insert into public.debts (
      party_type, party_id, ref_table, ref_id, original_amount,
      remaining_amount, due_date, status
    )
    values (
      'customer', p_customer_id, 'sales_orders', v_order_id,
      v_remaining, v_remaining, current_date + 7, 'unpaid'
    );
  end if;

  update public.sales_orders
  set status = 'completed'
  where id = v_order_id;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'sales_order.completed', 'sales_orders', v_order_id,
    jsonb_build_object(
      'code', upper(trim(p_code)),
      'subtotal', v_subtotal,
      'discount', p_discount,
      'total', v_total,
      'paid_amount', p_paid_amount,
      'cogs', round(v_total_cogs)
    )
  );

  return jsonb_build_object(
    'id', v_order_id,
    'code', upper(trim(p_code)),
    'status', 'completed',
    'already_completed', false,
    'subtotal', v_subtotal,
    'discount', p_discount,
    'total', v_total,
    'paid_amount', p_paid_amount,
    'cogs', round(v_total_cogs),
    'debt_amount', v_remaining
  );
end;
$$;

revoke all on function public.checkout_pos_order(
  text, uuid, public.payment_method, bigint, bigint, jsonb
) from public, anon, authenticated;
grant execute on function public.checkout_pos_order(
  text, uuid, public.payment_method, bigint, bigint, jsonb
) to authenticated, service_role;

comment on function public.checkout_pos_order(
  text, uuid, public.payment_method, bigint, bigint, jsonb
) is
  'POS nguyên tử cho sản phẩm pha theo đơn: active BOM, FEFO row lock, consumption, COGS, payment/debt và audit.';
