alter table public.suppliers
add column code text;

update public.suppliers
set code = 'NCC-' || upper(substr(replace(id::text, '-', ''), 1, 8))
where code is null;

alter table public.suppliers
alter column code set not null;

alter table public.suppliers
add constraint suppliers_code_key unique (code);
