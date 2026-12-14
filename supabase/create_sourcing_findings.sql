-- TruckParts AI: persist public supplier-search candidates.
-- Run once in Supabase SQL Editor for the existing Garage Operations project.
create table if not exists public.sb_sourcing_findings (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.sb_sales_leads(id) on delete cascade,
  supplier_name text not null,
  country text not null default 'Unknown',
  product_title text,
  source_url text not null,
  snippet text,
  stock_claim text not null default 'unknown',
  confidence integer not null default 20 check (confidence between 0 and 100),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','contacted','verified','rejected')),
  created_at timestamptz not null default now()
);

create index if not exists sb_sourcing_findings_lead_idx
  on public.sb_sourcing_findings (lead_id, created_at desc);
create index if not exists sb_sourcing_findings_country_idx
  on public.sb_sourcing_findings (country);

alter table public.sb_sourcing_findings enable row level security;

drop policy if exists sb_sourcing_findings_admin_read on public.sb_sourcing_findings;
create policy sb_sourcing_findings_admin_read
  on public.sb_sourcing_findings
  for select to authenticated
  using (coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin', false));

grant select on public.sb_sourcing_findings to authenticated;
grant all on public.sb_sourcing_findings to service_role;
