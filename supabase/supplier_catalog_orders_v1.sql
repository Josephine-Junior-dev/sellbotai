-- SELLBOT AI: in-app quote requests for supplier catalogue products.
-- Additive migration; uses the existing Garage Operations Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.sb_supplier_catalog_requests (
 id uuid primary key default gen_random_uuid(),
 customer_user_id uuid not null references auth.users(id) on delete cascade,
 customer_name text not null,
 customer_phone text not null,
 customer_email text,
 supplier_name text not null,
 product_name text not null,
 part_number text,
 category text,
 listed_fitment text,
 source_url text,
 truck_make text,
 truck_model text,
 truck_year text,
 chassis_number text,
 quantity integer not null default 1 check(quantity between 1 and 100),
 customer_notes text,
 request_status text not null default 'new'
  check(request_status in ('new','supplier_contacted','quoted','confirmed','fulfilled','cancelled','unable_to_source')),
 listed_price_kes numeric(14,2),
 supplier_cost_kes numeric(14,2),
 customer_quote_kes numeric(14,2),
 realised_margin_kes numeric(14,2),
 payment_status text not null default 'not_paid'
  check(payment_status in ('not_paid','pending','paid','refunded')),
 owner_notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create index if not exists sb_catalog_requests_customer_idx
 on public.sb_supplier_catalog_requests(customer_user_id,created_at desc);
create index if not exists sb_catalog_requests_status_idx
 on public.sb_supplier_catalog_requests(request_status,created_at desc);

alter table public.sb_supplier_catalog_requests enable row level security;
drop policy if exists sb_catalog_requests_customer_insert on public.sb_supplier_catalog_requests;
create policy sb_catalog_requests_customer_insert
 on public.sb_supplier_catalog_requests for insert to authenticated
 with check(customer_user_id=auth.uid());
drop policy if exists sb_catalog_requests_customer_read on public.sb_supplier_catalog_requests;
create policy sb_catalog_requests_customer_read
 on public.sb_supplier_catalog_requests for select to authenticated
 using(customer_user_id=auth.uid());
drop policy if exists sb_catalog_requests_admin_all on public.sb_supplier_catalog_requests;
create policy sb_catalog_requests_admin_all
 on public.sb_supplier_catalog_requests for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));

grant insert,select on public.sb_supplier_catalog_requests to authenticated;
grant select,update on public.sb_supplier_catalog_requests to authenticated;

create or replace function public.sb_catalog_request_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end $$;
drop trigger if exists sb_catalog_request_updated_at on public.sb_supplier_catalog_requests;
create trigger sb_catalog_request_updated_at before update on public.sb_supplier_catalog_requests
for each row execute function public.sb_catalog_request_updated_at();

-- Margin is calculated only after the owner records a fulfilled, paid order.
create or replace function public.sb_catalog_request_margin_guard()
returns trigger language plpgsql as $$
begin
 if new.request_status='fulfilled' and new.payment_status='paid'
    and new.customer_quote_kes is not null and new.supplier_cost_kes is not null then
   new.realised_margin_kes := (new.customer_quote_kes-new.supplier_cost_kes)*new.quantity;
 else
   new.realised_margin_kes := null;
 end if;
 return new;
end $$;
drop trigger if exists sb_catalog_request_margin_guard on public.sb_supplier_catalog_requests;
create trigger sb_catalog_request_margin_guard before insert or update on public.sb_supplier_catalog_requests
for each row execute function public.sb_catalog_request_margin_guard();
