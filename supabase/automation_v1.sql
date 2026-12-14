-- SELLBOT AI automation foundation. Additive migration for existing Garage Operations project.
-- SECURITY: GROQ_API_KEY is NOT a database value and cannot be checked or stored by this SQL.
-- Configure/reuse it under Supabase Dashboard > Project Settings > Edge Functions > Secrets.
-- The sellbot-agent Edge Function reads Deno.env.get('GROQ_API_KEY') server-side.
create extension if not exists pgcrypto;
create table if not exists public.sb_ai_conversations(
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null,
 lead_id uuid references public.sb_sales_leads(id) on delete set null,
 role text not null check(role in ('user','assistant','system')), message text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.sb_buyer_prospects(
 id uuid primary key default gen_random_uuid(), business_name text, contact_name text, public_phone text,
 public_email text, website text, town text, country text not null default 'Kenya',
 business_type text, source_url text, source_name text, search_query text,
 fit_score integer not null default 0 check(fit_score between 0 and 100),
 buying_signal text, review_status text not null default 'needs_review' check(review_status in ('needs_review','approved','rejected','contacted')),
 contact_consent boolean not null default false, owner_notes text,
 created_at timestamptz not null default now()
);
create table if not exists public.sb_sales_quotes(
 id uuid primary key default gen_random_uuid(), lead_id uuid references public.sb_sales_leads(id) on delete cascade,
 supplier_inventory_id uuid references public.sb_supplier_inventory(id) on delete set null,
 supplier_cost numeric(14,2), supplier_currency text default 'KES', exchange_rate numeric(14,4) default 1,
 extra_costs_kes numeric(14,2) default 0, target_margin_pct numeric(6,2) default 20,
 selling_price_kes numeric(14,2), quote_status text not null default 'draft' check(quote_status in ('draft','sent','accepted','rejected','expired')),
 valid_until date, created_by uuid references auth.users(id), created_at timestamptz not null default now()
);
alter table public.sb_ai_conversations enable row level security;
alter table public.sb_buyer_prospects enable row level security;
alter table public.sb_sales_quotes enable row level security;
drop policy if exists sb_ai_conversations_own on public.sb_ai_conversations;
create policy sb_ai_conversations_own on public.sb_ai_conversations for all to authenticated
 using(user_id=auth.uid() or coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(user_id=auth.uid() or coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_buyer_prospects_admin on public.sb_buyer_prospects;
create policy sb_buyer_prospects_admin on public.sb_buyer_prospects for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_sales_quotes_admin on public.sb_sales_quotes;
create policy sb_sales_quotes_admin on public.sb_sales_quotes for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
grant select,insert on public.sb_ai_conversations to authenticated;
grant select,insert,update,delete on public.sb_buyer_prospects,public.sb_sales_quotes to authenticated;
