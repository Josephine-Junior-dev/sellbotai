-- SELLBOT AI sales desk and customer part requests (additive; reuses Garage Operations).
create extension if not exists pgcrypto;

create table if not exists public.sb_sales_leads (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 phone text not null,
 email text,
 company_name text,
 town text,
 truck_make text not null,
 truck_model text,
 part_needed text not null,
 part_number text,
 notes text,
 contact_consent boolean not null default false,
 lead_source text not null default 'website',
 lead_status text not null default 'new' check (lead_status in ('new','contacted','quoted','won','lost')),
 kenya_search_status text not null default 'not_checked' check (kenya_search_status in ('not_checked','found','not_found')),
 international_search_status text not null default 'not_checked' check (international_search_status in ('not_checked','found','not_found')),
 owner_notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.sb_owner_notifications (
 id uuid primary key default gen_random_uuid(),
 notification_type text not null,
 title text not null,
 message text not null,
 lead_id uuid references public.sb_sales_leads(id) on delete cascade,
 read_at timestamptz,
 created_at timestamptz not null default now()
);

create index if not exists sb_sales_leads_created_idx on public.sb_sales_leads(created_at desc);
create index if not exists sb_sales_leads_status_idx on public.sb_sales_leads(lead_status,created_at desc);
create index if not exists sb_owner_notifications_unread_idx on public.sb_owner_notifications(read_at,created_at desc);

alter table public.sb_sales_leads enable row level security;
alter table public.sb_owner_notifications enable row level security;

drop policy if exists sb_sales_leads_public_insert on public.sb_sales_leads;
create policy sb_sales_leads_public_insert on public.sb_sales_leads
 for insert to anon,authenticated with check (
  length(trim(customer_name)) between 2 and 120
  and length(trim(phone)) between 7 and 30
  and length(trim(truck_make)) between 1 and 100
  and length(trim(part_needed)) between 2 and 200
  and contact_consent = true
 );
drop policy if exists sb_sales_leads_admin_read on public.sb_sales_leads;
create policy sb_sales_leads_admin_read on public.sb_sales_leads
 for select to authenticated using (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_sales_leads_admin_update on public.sb_sales_leads;
create policy sb_sales_leads_admin_update on public.sb_sales_leads
 for update to authenticated using (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));

drop policy if exists sb_owner_notifications_admin_read on public.sb_owner_notifications;
create policy sb_owner_notifications_admin_read on public.sb_owner_notifications
 for select to authenticated using (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_owner_notifications_admin_update on public.sb_owner_notifications;
create policy sb_owner_notifications_admin_update on public.sb_owner_notifications
 for update to authenticated using (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check (coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));

grant insert on public.sb_sales_leads to anon,authenticated;
grant select,update on public.sb_sales_leads to authenticated;
grant select,update on public.sb_owner_notifications to authenticated;

create or replace function public.sb_notify_owner_on_kenya_no_match()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.kenya_search_status='not_found' and
    (tg_op='INSERT' or old.kenya_search_status is distinct from new.kenya_search_status) then
   insert into public.sb_owner_notifications(notification_type,title,message,lead_id)
   values ('kenya_part_unavailable','Part not found in Kenya',
     'Kenyan supplier search found no match for '||new.part_needed||' ('||new.truck_make||' '||coalesce(new.truck_model,'')||'). Check international sourcing.',
     new.id);
 end if;
 return new;
end $$;
drop trigger if exists sb_notify_owner_kenya_no_match on public.sb_sales_leads;
create trigger sb_notify_owner_kenya_no_match
 after insert or update of kenya_search_status on public.sb_sales_leads
 for each row execute function public.sb_notify_owner_on_kenya_no_match();

create or replace function public.sb_sales_lead_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end $$;
drop trigger if exists sb_sales_lead_updated_at on public.sb_sales_leads;
create trigger sb_sales_lead_updated_at before update on public.sb_sales_leads
 for each row execute function public.sb_sales_lead_updated_at();

-- Public visitors may submit requests but cannot set internal sales/search outcomes.
create or replace function public.sb_lock_public_sales_lead_fields()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 new.lead_status:='new';
 new.kenya_search_status:='not_checked';
 new.international_search_status:='not_checked';
 new.owner_notes:=null;
 new.lead_source:='website';
 return new;
end $$;
drop trigger if exists sb_lock_public_sales_lead_fields on public.sb_sales_leads;
create trigger sb_lock_public_sales_lead_fields before insert on public.sb_sales_leads
 for each row execute function public.sb_lock_public_sales_lead_fields();
