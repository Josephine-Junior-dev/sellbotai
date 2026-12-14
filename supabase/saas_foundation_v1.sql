-- TruckParts AI SaaS foundation v1. Additive migration; reuses Garage Operations.
create extension if not exists pgcrypto;

create table if not exists public.sb_organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(trim(name)) between 2 and 140),
 slug text not null unique,
 owner_user_id uuid not null references auth.users(id) on delete cascade,
 organization_type text not null default 'parts_business' check (organization_type in ('parts_business','garage','fleet','supplier','distributor')),
 country text not null default 'Kenya',
 currency text not null default 'KES',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.sb_organization_members (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.sb_organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check(role in ('owner','admin','sales','inventory','viewer')),
 created_at timestamptz not null default now(),
 unique(organization_id,user_id)
);
create index if not exists sb_org_members_user_idx on public.sb_organization_members(user_id);

create table if not exists public.sb_subscription_plans (
 id text primary key,
 name text not null,
 monthly_price_kes numeric(12,2) not null default 0,
 annual_price_kes numeric(12,2) not null default 0,
 max_members integer not null,
 max_listings integer not null,
 monthly_ai_searches integer not null,
 features jsonb not null default '[]'::jsonb,
 active boolean not null default true,
 sort_order integer not null default 0
);
insert into public.sb_subscription_plans(id,name,monthly_price_kes,annual_price_kes,max_members,max_listings,monthly_ai_searches,features,sort_order)
values
 ('starter','Starter',0,0,1,25,10,'["Marketplace storefront","Part requests","Basic sourcing desk"]'::jsonb,1),
 ('growth','Growth',2500,25000,5,500,200,'["Team accounts","Supplier sourcing workflow","Sales pipeline","Priority support"]'::jsonb,2),
 ('business','Business',7500,75000,20,2500,1000,'["Multi-branch operations","Advanced sourcing","Team roles","Business analytics"]'::jsonb,3),
 ('enterprise','Enterprise',0,0,100,10000,5000,'["Custom onboarding","API access by agreement","Dedicated support"]'::jsonb,4)
on conflict(id) do update set name=excluded.name,monthly_price_kes=excluded.monthly_price_kes,annual_price_kes=excluded.annual_price_kes,max_members=excluded.max_members,max_listings=excluded.max_listings,monthly_ai_searches=excluded.monthly_ai_searches,features=excluded.features,sort_order=excluded.sort_order;

create table if not exists public.sb_subscriptions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null unique references public.sb_organizations(id) on delete cascade,
 plan_id text not null default 'starter' references public.sb_subscription_plans(id),
 status text not null default 'trial' check(status in ('trial','active','past_due','cancelled','suspended')),
 billing_cycle text not null default 'monthly' check(billing_cycle in ('monthly','annual')),
 current_period_start timestamptz not null default now(),
 current_period_end timestamptz not null default (now()+interval '14 days'),
 provider text not null default 'manual' check(provider in ('manual','mpesa','stripe','paystack')),
 provider_reference text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.sb_billing_requests (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.sb_organizations(id) on delete cascade,
 requested_by uuid not null references auth.users(id) on delete cascade,
 plan_id text not null references public.sb_subscription_plans(id),
 billing_cycle text not null default 'monthly' check(billing_cycle in ('monthly','annual')),
 payment_method text not null default 'mpesa' check(payment_method in ('mpesa','bank','card','contact_sales')),
 status text not null default 'pending' check(status in ('pending','approved','rejected','paid')),
 created_at timestamptz not null default now()
);
create table if not exists public.sb_usage_events (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.sb_organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 event_type text not null,
 quantity integer not null default 1 check(quantity>0),
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists sb_usage_org_date_idx on public.sb_usage_events(organization_id,created_at desc);
create table if not exists public.sb_audit_log (
 id bigint generated always as identity primary key,
 organization_id uuid references public.sb_organizations(id) on delete cascade,
 actor_user_id uuid references auth.users(id) on delete set null,
 action text not null,
 entity_type text not null,
 entity_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

create or replace function public.sb_is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.sb_organization_members m where m.organization_id=p_org and m.user_id=auth.uid())
$$;
create or replace function public.sb_is_org_admin(p_org uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.sb_organization_members m where m.organization_id=p_org and m.user_id=auth.uid() and m.role in ('owner','admin'))
$$;
grant execute on function public.sb_is_org_member(uuid),public.sb_is_org_admin(uuid) to authenticated;

create or replace function public.sb_org_after_create()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.sb_organization_members(organization_id,user_id,role) values(new.id,new.owner_user_id,'owner') on conflict do nothing;
 insert into public.sb_subscriptions(organization_id,plan_id,status) values(new.id,'starter','trial') on conflict(organization_id) do nothing;
 insert into public.sb_audit_log(organization_id,actor_user_id,action,entity_type,entity_id) values(new.id,new.owner_user_id,'organization_created','organization',new.id::text);
 return new;
end $$;
drop trigger if exists sb_org_created on public.sb_organizations;
create trigger sb_org_created after insert on public.sb_organizations for each row execute function public.sb_org_after_create();

alter table public.sb_organizations enable row level security;
alter table public.sb_organization_members enable row level security;
alter table public.sb_subscription_plans enable row level security;
alter table public.sb_subscriptions enable row level security;
alter table public.sb_billing_requests enable row level security;
alter table public.sb_usage_events enable row level security;
alter table public.sb_audit_log enable row level security;

drop policy if exists sb_org_read_member on public.sb_organizations;
create policy sb_org_read_member on public.sb_organizations for select to authenticated using(public.sb_is_org_member(id));
drop policy if exists sb_org_create_self on public.sb_organizations;
create policy sb_org_create_self on public.sb_organizations for insert to authenticated with check(owner_user_id=auth.uid());
drop policy if exists sb_org_update_admin on public.sb_organizations;
create policy sb_org_update_admin on public.sb_organizations for update to authenticated using(public.sb_is_org_admin(id)) with check(public.sb_is_org_admin(id));

drop policy if exists sb_org_members_read on public.sb_organization_members;
create policy sb_org_members_read on public.sb_organization_members for select to authenticated using(user_id=auth.uid() or public.sb_is_org_admin(organization_id));
drop policy if exists sb_org_members_admin on public.sb_organization_members;
create policy sb_org_members_admin on public.sb_organization_members for all to authenticated using(public.sb_is_org_admin(organization_id)) with check(public.sb_is_org_admin(organization_id));

drop policy if exists sb_plans_public_read on public.sb_subscription_plans;
create policy sb_plans_public_read on public.sb_subscription_plans for select to anon,authenticated using(active=true);
drop policy if exists sb_subscriptions_member_read on public.sb_subscriptions;
create policy sb_subscriptions_member_read on public.sb_subscriptions for select to authenticated using(public.sb_is_org_member(organization_id));
drop policy if exists sb_billing_request_member_read on public.sb_billing_requests;
create policy sb_billing_request_member_read on public.sb_billing_requests for select to authenticated using(public.sb_is_org_member(organization_id));
drop policy if exists sb_billing_request_owner_insert on public.sb_billing_requests;
create policy sb_billing_request_owner_insert on public.sb_billing_requests for insert to authenticated with check(requested_by=auth.uid() and public.sb_is_org_admin(organization_id));
drop policy if exists sb_usage_member_read on public.sb_usage_events;
create policy sb_usage_member_read on public.sb_usage_events for select to authenticated using(public.sb_is_org_member(organization_id));
drop policy if exists sb_usage_self_insert on public.sb_usage_events;
create policy sb_usage_self_insert on public.sb_usage_events for insert to authenticated with check(user_id=auth.uid() and public.sb_is_org_member(organization_id));
drop policy if exists sb_audit_admin_read on public.sb_audit_log;
create policy sb_audit_admin_read on public.sb_audit_log for select to authenticated using(public.sb_is_org_admin(organization_id));

grant select,insert,update on public.sb_organizations to authenticated;
grant select,insert,update,delete on public.sb_organization_members to authenticated;
grant select on public.sb_subscription_plans to anon,authenticated;
grant select on public.sb_subscriptions,public.sb_billing_requests,public.sb_usage_events,public.sb_audit_log to authenticated;
grant insert on public.sb_billing_requests,public.sb_usage_events to authenticated;
