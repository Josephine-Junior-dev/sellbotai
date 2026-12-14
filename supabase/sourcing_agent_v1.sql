-- SELLBOT AI automatic Kenya-first sourcing. Run in Garage Operations SQL Editor.
create table if not exists public.sb_sourcing_findings (
 id uuid primary key default gen_random_uuid(), lead_id uuid not null references public.sb_sales_leads(id) on delete cascade,
 supplier_name text not null, country text not null default 'Kenya', product_title text, source_url text, snippet text,
 stock_claim text not null default 'unknown', confidence int not null default 20 check(confidence between 0 and 100),
 verification_status text not null default 'unverified' check(verification_status in ('unverified','contacted','stock_confirmed','fitment_confirmed','rejected')),
 checked_at timestamptz not null default now(), owner_notes text
);
create index if not exists sb_sourcing_findings_lead_idx on public.sb_sourcing_findings(lead_id,checked_at desc);
alter table public.sb_sourcing_findings enable row level security;
drop policy if exists sb_sourcing_findings_admin_all on public.sb_sourcing_findings;
create policy sb_sourcing_findings_admin_all on public.sb_sourcing_findings for all to authenticated
 using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false))
 with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
grant select,insert,update,delete on public.sb_sourcing_findings to authenticated;
create or replace function public.sb_notify_owner_new_part_request()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.sb_owner_notifications(notification_type,title,message,lead_id)
 values('new_part_request','New customer part search','Find '||new.part_needed||' for '||new.truck_make||' '||coalesce(new.truck_model,'')||'. Kenya-first sourcing started. Contact: '||new.phone,new.id);
 return new;
end $$;
drop trigger if exists sb_notify_owner_new_part_request on public.sb_sales_leads;
create trigger sb_notify_owner_new_part_request after insert on public.sb_sales_leads for each row execute function public.sb_notify_owner_new_part_request();
