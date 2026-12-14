-- SELLBOT AI supplier directory and inventory desk. Additive; reuses Garage Operations.
create extension if not exists pgcrypto;
create table if not exists public.sb_suppliers(
 id uuid primary key default gen_random_uuid(),
 business_name text not null,
 country text not null default 'Kenya',
 town text,
 phone text,
 email text,
 website text,
 source_type text not null default 'manual' check(source_type in ('manual','approved_feed','api')),
 verification_status text not null default 'unverified' check(verification_status in ('unverified','contacted','verified','suspended')),
 owner_notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.sb_supplier_inventory(
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null references public.sb_suppliers(id) on delete cascade,
 truck_make text not null,
 truck_model text,
 part_name text not null,
 part_number text,
 description text,
 price numeric(14,2),
 currency text not null default 'KES',
 quantity integer not null default 0 check(quantity>=0),
 item_condition text not null default 'Unknown' check(item_condition in ('New','Used','Refurbished','Unknown')),
 product_url text,
 image_url text,
 availability_status text not null default 'unconfirmed' check(availability_status in ('unconfirmed','in_stock','out_of_stock','quote_required')),
 last_verified_at timestamptz,
 source_type text not null default 'manual' check(source_type in ('manual','approved_feed','api')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.sb_sourcing_searches(
 id uuid primary key default gen_random_uuid(),
 lead_id uuid references public.sb_sales_leads(id) on delete set null,
 query_text text not null,
 country_scope text not null default 'Kenya' check(country_scope in ('Kenya','International')),
 result_count integer not null default 0,
 searched_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists sb_suppliers_country_idx on public.sb_suppliers(country,verification_status);
create index if not exists sb_supplier_inventory_part_idx on public.sb_supplier_inventory(truck_make,truck_model,part_name);
alter table public.sb_suppliers enable row level security;
alter table public.sb_supplier_inventory enable row level security;
alter table public.sb_sourcing_searches enable row level security;
drop policy if exists sb_suppliers_admin_all on public.sb_suppliers;
create policy sb_suppliers_admin_all on public.sb_suppliers for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_supplier_inventory_admin_all on public.sb_supplier_inventory;
create policy sb_supplier_inventory_admin_all on public.sb_supplier_inventory for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_sourcing_searches_admin_all on public.sb_sourcing_searches;
create policy sb_sourcing_searches_admin_all on public.sb_sourcing_searches for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
grant select,insert,update,delete on public.sb_suppliers,public.sb_supplier_inventory,public.sb_sourcing_searches to authenticated;
create or replace function public.sb_supplier_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
drop trigger if exists sb_suppliers_updated_at on public.sb_suppliers;
create trigger sb_suppliers_updated_at before update on public.sb_suppliers for each row execute function public.sb_supplier_updated_at();
drop trigger if exists sb_supplier_inventory_updated_at on public.sb_supplier_inventory;
create trigger sb_supplier_inventory_updated_at before update on public.sb_supplier_inventory for each row execute function public.sb_supplier_updated_at();
