alter table public.products
add column is_demo boolean not null default false;

alter table public.materials
add column is_demo boolean not null default false;

alter table public.boms
add column is_demo boolean not null default false;

create index products_demo_idx on public.products (id) where is_demo;
create index materials_demo_idx on public.materials (id) where is_demo;
create index boms_demo_idx on public.boms (id) where is_demo;

update public.products
set is_demo = true
where sku in (
  'LY-BO-01', 'LY-BO-02', 'LY-BO-03', 'LY-BO-04', 'LY-BO-05',
  'LY-BO-06', 'LY-BO-07', 'LY-BO-08', 'LY-BO-09', 'LY-BO-10'
);

update public.materials
set is_demo = true
where sku in (
  'NL-BO-SAP', 'NL-SUA-DAC', 'NL-SUA-TUOI', 'NL-SUA-DUA',
  'NL-CA-PHE', 'NL-SAU-RIENG', 'NL-CACAO', 'NL-KEM-DUA',
  'NL-XOAI', 'NL-CHUOI', 'NL-WHEY', 'NL-DUONG', 'NL-DA',
  'VT-LY-500', 'VT-LY-400', 'VT-NAP', 'VT-ONG-HUT', 'VT-MUONG'
);

update public.boms
set is_demo = true
where product_id in (select id from public.products where is_demo);

create or replace function public.cleanup_demo_data()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  deleted_boms integer := 0;
  deleted_products integer := 0;
  deleted_materials integer := 0;
begin
  delete from public.boms where is_demo;
  get diagnostics deleted_boms = row_count;

  delete from public.products where is_demo;
  get diagnostics deleted_products = row_count;

  delete from public.materials where is_demo;
  get diagnostics deleted_materials = row_count;

  return jsonb_build_object(
    'boms', deleted_boms,
    'products', deleted_products,
    'materials', deleted_materials
  );
end;
$$;

revoke all on function public.cleanup_demo_data() from public, anon, authenticated;
grant execute on function public.cleanup_demo_data() to service_role;

comment on function public.cleanup_demo_data() is
  'Xóa nguyên tử chỉ các Master Data/BOM có is_demo=true. Khóa ngoại sẽ chặn nếu dữ liệu thật đang tham chiếu.';
