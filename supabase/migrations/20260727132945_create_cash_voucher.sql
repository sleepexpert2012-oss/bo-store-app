alter table public.cash_transactions
add column request_id uuid unique,
add column document_date date not null default current_date;

create index cash_transactions_document_date_idx
on public.cash_transactions (document_date desc, created_at desc);

create or replace function public.create_cash_voucher(
  p_request_id uuid,
  p_type public.cash_transaction_type,
  p_account public.cash_account,
  p_finance_category_id uuid,
  p_amount bigint,
  p_document_date date,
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
  v_category public.finance_categories%rowtype;
  v_existing public.cash_transactions%rowtype;
  v_id uuid;
  v_legacy_category public.cash_category;
begin
  select role into v_role
  from public.profiles
  where id = v_user_id and is_active;

  if v_role is null or v_role <> 'admin' then
    raise exception using errcode = '42501', message = 'Chỉ quản trị viên được tạo phiếu thu/chi.';
  end if;

  select * into v_existing
  from public.cash_transactions
  where request_id = p_request_id;
  if found then
    return jsonb_build_object(
      'id', v_existing.id,
      'already_created', true,
      'amount', v_existing.amount
    );
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception using errcode = '22023', message = 'Số tiền phải lớn hơn 0.';
  end if;
  if p_document_date is null or p_document_date > current_date then
    raise exception using errcode = '22023', message = 'Ngày chứng từ không hợp lệ.';
  end if;

  select * into v_category
  from public.finance_categories
  where id = p_finance_category_id and is_active;
  if not found then
    raise exception using errcode = 'P0002', message = 'Không tìm thấy mã khoản mục.';
  end if;
  if v_category.transaction_type <> p_type then
    raise exception using errcode = '22023', message = 'Mã khoản mục không khớp loại phiếu.';
  end if;

  v_legacy_category := case
    when v_category.code like 'DT-BH-%' then 'ban_hang'::public.cash_category
    when v_category.code = 'TS-HTK-001' then 'mua_hang'::public.cash_category
    when v_category.code = 'CP-MB-001' then 'mat_bang'::public.cash_category
    when v_category.code = 'CP-NS-001' then 'nhan_cong'::public.cash_category
    when v_category.code = 'CP-VC-001' then 'van_chuyen'::public.cash_category
    else 'khac'::public.cash_category
  end;

  insert into public.cash_transactions (
    request_id, type, account, amount, category, finance_category_id,
    document_date, note, created_by
  )
  values (
    p_request_id, p_type, p_account, p_amount, v_legacy_category,
    v_category.id, p_document_date, nullif(trim(p_note), ''), v_user_id
  )
  returning id into v_id;

  insert into public.audit_logs (
    user_id, action, table_name, record_id, after
  )
  values (
    v_user_id, 'cash_voucher.created', 'cash_transactions', v_id,
    jsonb_build_object(
      'type', p_type,
      'account', p_account,
      'amount', p_amount,
      'finance_category_code', v_category.code,
      'document_date', p_document_date
    )
  );

  return jsonb_build_object(
    'id', v_id,
    'already_created', false,
    'amount', p_amount,
    'category_code', v_category.code
  );
end;
$$;

revoke all on function public.create_cash_voucher(
  uuid, public.cash_transaction_type, public.cash_account, uuid, bigint, date, text
) from public, anon;
grant execute on function public.create_cash_voucher(
  uuid, public.cash_transaction_type, public.cash_account, uuid, bigint, date, text
) to authenticated;

comment on function public.create_cash_voucher(
  uuid, public.cash_transaction_type, public.cash_account, uuid, bigint, date, text
) is 'Tạo phiếu thu/chi thủ công theo taxonomy chuẩn, admin-only và idempotent.';
