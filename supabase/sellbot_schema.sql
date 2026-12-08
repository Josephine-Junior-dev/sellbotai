-- SELLBOT AI initial schema for the existing Garage Operations Supabase project.
-- Run in Supabase SQL Editor. All tables are prefixed sb_ and isolated by owner.
create extension if not exists pgcrypto;
create table if not exists public.sb_businesses (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 business_name text not null,
 selling_area text,
 payment_preferences text default 'Cash and M-Pesa on delivery',
 created_at timestamptz not null default now()
);
create table if not exists public.sb_products (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 business_id uuid references public.sb_businesses(id) on delete cascade,
 name text not null,
 details text,
 supplier_cost numeric(12,2) not null default 0 check(supplier_cost>=0),
 transport_cost numeric(12,2) not null default 0 check(transport_cost>=0),
 delivery_cost numeric(12,2) not null default 0 check(delivery_cost>=0),
 other_cost numeric(12,2) not null default 0 check(other_cost>=0),
 desired_profit numeric(12,2) not null default 0 check(desired_profit>=0),
 stock_count integer not null default 0 check(stock_count>=0),
 supplier_source text,
 supplier_checked_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.sb_leads (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 business_id uuid references public.sb_businesses(id) on delete cascade,
 product_id uuid references public.sb_products(id) on delete set null,
 customer_name text not null,
 phone text not null,
 location text not null,
 budget numeric(12,2),
 readiness text not null default 'warm' check(readiness in ('hot','warm','cold')),
 payment_preference text,
 notes text,
 created_at timestamptz not null default now()
);
create table if not exists public.sb_orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 business_id uuid references public.sb_businesses(id) on delete cascade,
 product_id uuid references public.sb_products(id) on delete set null,
 customer_name text not null,
 phone text not null,
 delivery_location text not null,
 quantity integer not null default 1 check(quantity>0),
 unit_price numeric(12,2) not null,
 total_amount numeric(12,2) not null,
 expected_profit numeric(12,2) not null default 0,
 payment_method text not null default 'Cash on delivery',
 payment_status text not null default 'unverified' check(payment_status in ('unverified','verified','refunded')),
 order_status text not null default 'pending_confirmation' check(order_status in ('pending_confirmation','confirmed','sourcing','out_for_delivery','delivered','cancelled','returned')),
 notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.sb_supplier_quotes (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid references public.sb_products(id) on delete cascade,
 supplier_name text not null,
 source_url text,
 quoted_price numeric(12,2),
 currency text default 'KES',
 stock_status text,
 checked_at timestamptz not null default now(),
 notes text
);
alter table public.sb_businesses enable row level security;
alter table public.sb_products enable row level security;
alter table public.sb_leads enable row level security;
alter table public.sb_orders enable row level security;
alter table public.sb_supplier_quotes enable row level security;
do $$ declare t text; begin
 foreach t in array array['sb_businesses','sb_products','sb_leads','sb_orders','sb_supplier_quotes'] loop
  execute format('drop policy if exists %I on public.%I', t||'_owner_all', t);
  execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t||'_owner_all', t);
 end loop;
end $$;
grant select,insert,update,delete on public.sb_businesses,public.sb_products,public.sb_leads,public.sb_orders,public.sb_supplier_quotes to authenticated;
