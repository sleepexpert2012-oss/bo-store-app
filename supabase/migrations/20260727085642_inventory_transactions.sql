alter type public.material_movement_type add value if not exists 'wastage_out';

create table public.material_wastage_records (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  material_id uuid not null references public.materials(id),
  material_batch_id uuid not null references public.material_batches(id),
  qty numeric(14, 4) not null check (qty > 0),
  unit_cost bigint not null check (unit_cost >= 0),
  reason text not null check (reason in ('expired', 'quality', 'preparation', 'breakage')),
  note text,
  recorded_by uuid not null references public.profiles(id),
  recorded_at timestamptz not null default now()
);

create table public.material_batch_stocktake_items (
  id uuid primary key default gen_random_uuid(),
  stocktake_id uuid not null references public.stocktakes(id) on delete cascade,
  material_id uuid not null references public.materials(id),
  material_batch_id uuid not null references public.material_batches(id),
  system_qty numeric(14, 4) not null check (system_qty >= 0),
  counted_qty numeric(14, 4) not null check (counted_qty >= 0),
  variance numeric(14, 4) generated always as (counted_qty - system_qty) stored,
  created_at timestamptz not null default now(),
  unique (stocktake_id, material_batch_id)
);

create index material_wastage_month_idx
on public.material_wastage_records (recorded_at, material_id);

alter table public.material_wastage_records enable row level security;
alter table public.material_batch_stocktake_items enable row level security;
revoke all on public.material_wastage_records from anon, authenticated;
revoke all on public.material_batch_stocktake_items from anon, authenticated;
grant all on public.material_wastage_records to service_role;
grant all on public.material_batch_stocktake_items to service_role;

create or replace function public.record_material_wastage(
  p_request_id uuid,
  p_material_batch_id uuid,
  p_qty numeric,
  p_reason text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_role public.app_role;
  v_batch public.material_batches%rowtype;
  v_existing public.material_wastage_records%rowtype;
  v_record_id uuid;
begin
  select role into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role not in ('admin', 'warehouse') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền ghi hao hụt.';
  end if;

  select * into v_existing
  from public.material_wastage_records
  where request_id = p_request_id;

  if found then
    return jsonb_build_object(
      'id', v_existing.id,
      'already_recorded', true,
      'qty', v_existing.qty
    );
  end if;

  if p_qty is null or p_qty <= 0 then
    raise exception using errcode = '22023', message = 'Số lượng hao hụt phải lớn hơn 0.';
  end if;
  if p_reason not in ('expired', 'quality', 'preparation', 'breakage') then
    raise exception using errcode = '22023', message = 'Lý do hao hụt không hợp lệ.';
  end if;

  select * into v_batch
  from public.material_batches
  where id = p_material_batch_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Không tìm thấy lô vật tư.';
  end if;
  if p_qty > v_batch.qty_remaining then
    raise exception using errcode = '22023', message = 'Hao hụt vượt tồn khả dụng của lô.';
  end if;

  update public.material_batches
  set qty_remaining = qty_remaining - p_qty
  where id = v_batch.id;

  insert into public.material_wastage_records (
    request_id, material_id, material_batch_id, qty, unit_cost,
    reason, note, recorded_by
  )
  values (
    p_request_id, v_batch.material_id, v_batch.id, p_qty, v_batch.unit_cost,
    p_reason, nullif(trim(p_note), ''), v_user_id
  )
  returning id into v_record_id;

  insert into public.material_stock_movements (
    material_id, material_batch_id, type, qty, reason, ref_table, ref_id, created_by
  )
  values (
    v_batch.material_id, v_batch.id, 'wastage_out', p_qty, p_reason,
    'material_wastage_records', v_record_id, v_user_id
  );

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'material_wastage.recorded', 'material_wastage_records', v_record_id,
    jsonb_build_object('batch_id', v_batch.id, 'qty', p_qty, 'reason', p_reason)
  );

  return jsonb_build_object(
    'id', v_record_id,
    'already_recorded', false,
    'qty', p_qty,
    'remaining_qty', v_batch.qty_remaining - p_qty
  );
end;
$$;

create or replace function public.close_material_stocktake(
  p_period date,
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
  v_stocktake public.stocktakes%rowtype;
  v_line record;
  v_batch public.material_batches%rowtype;
  v_line_count integer;
  v_unique_count integer;
  v_expected_count integer;
  v_variance numeric(14, 4);
  v_adjustment_count integer := 0;
begin
  select role into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role not in ('admin', 'warehouse') then
    raise exception using errcode = '42501', message = 'Bạn không có quyền đóng kiểm kê.';
  end if;

  if p_period is null or p_period <> date_trunc('month', p_period)::date then
    raise exception using errcode = '22023', message = 'Kỳ kiểm kê phải là ngày đầu tháng.';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception using errcode = '22023', message = 'Kiểm kê phải có chi tiết lô.';
  end if;

  select * into v_stocktake
  from public.stocktakes
  where period = p_period
  for update;

  if found and v_stocktake.status = 'closed' then
    return jsonb_build_object(
      'id', v_stocktake.id,
      'already_closed', true,
      'adjustment_count', (
        select count(*) from public.material_batch_stocktake_items
        where stocktake_id = v_stocktake.id and variance <> 0
      )
    );
  end if;

  if not found then
    insert into public.stocktakes (
      period, stocktake_date, status, note, created_by
    )
    values (
      p_period, current_date, 'open', nullif(trim(p_note), ''), v_user_id
    )
    returning * into v_stocktake;
  end if;

  select count(*), count(distinct material_batch_id)
  into v_line_count, v_unique_count
  from jsonb_to_recordset(p_lines)
    as line(material_batch_id uuid, counted_qty numeric);

  if v_line_count <> v_unique_count then
    raise exception using errcode = '22023', message = 'Một lô không được lặp trong kiểm kê.';
  end if;

  select count(*) into v_expected_count
  from public.material_batches
  where qty_remaining > 0;

  if v_line_count <> v_expected_count then
    raise exception using errcode = '22023', message = 'Phải kiểm kê đủ tất cả lô đang còn tồn.';
  end if;

  for v_line in
    select *
    from jsonb_to_recordset(p_lines)
      as line(material_batch_id uuid, counted_qty numeric)
  loop
    if v_line.counted_qty is null or v_line.counted_qty < 0 then
      raise exception using errcode = '22023', message = 'Số đếm thực tế không hợp lệ.';
    end if;

    select * into v_batch
    from public.material_batches
    where id = v_line.material_batch_id and qty_remaining > 0
    for update;

    if not found then
      raise exception using errcode = 'P0002', message = 'Lô kiểm kê không tồn tại hoặc đã hết tồn.';
    end if;

    v_variance := v_line.counted_qty - v_batch.qty_remaining;
    insert into public.material_batch_stocktake_items (
      stocktake_id, material_id, material_batch_id, system_qty, counted_qty
    )
    values (
      v_stocktake.id, v_batch.material_id, v_batch.id,
      v_batch.qty_remaining, v_line.counted_qty
    );

    if v_variance <> 0 then
      update public.material_batches
      set qty_remaining = v_line.counted_qty
      where id = v_batch.id;

      insert into public.material_stock_movements (
        material_id, material_batch_id, type, qty, reason, ref_table, ref_id, created_by
      )
      values (
        v_batch.material_id, v_batch.id,
        case when v_variance > 0 then 'adjust_in'::public.material_movement_type
             else 'adjust_out'::public.material_movement_type end,
        abs(v_variance), 'Đóng kiểm kê ' || p_period::text,
        'stocktakes', v_stocktake.id, v_user_id
      );
      v_adjustment_count := v_adjustment_count + 1;
    end if;
  end loop;

  update public.stocktakes
  set status = 'closed',
      note = coalesce(nullif(trim(p_note), ''), note)
  where id = v_stocktake.id;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'stocktake.closed', 'stocktakes', v_stocktake.id,
    jsonb_build_object('period', p_period, 'adjustment_count', v_adjustment_count)
  );

  return jsonb_build_object(
    'id', v_stocktake.id,
    'already_closed', false,
    'adjustment_count', v_adjustment_count
  );
end;
$$;

revoke all on function public.record_material_wastage(uuid, uuid, numeric, text, text)
from public, anon, authenticated;
grant execute on function public.record_material_wastage(uuid, uuid, numeric, text, text)
to authenticated, service_role;

revoke all on function public.close_material_stocktake(date, text, jsonb)
from public, anon, authenticated;
grant execute on function public.close_material_stocktake(date, text, jsonb)
to authenticated, service_role;

comment on function public.record_material_wastage(uuid, uuid, numeric, text, text) is
  'Ghi hao hụt lô vật tư nguyên tử, chống request lặp và không cho âm kho.';
comment on function public.close_material_stocktake(date, text, jsonb) is
  'Đóng kiểm kê tháng nguyên tử cho toàn bộ lô còn tồn và ghi movement điều chỉnh.';
