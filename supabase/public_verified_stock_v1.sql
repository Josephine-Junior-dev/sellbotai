-- TruckParts AI public marketplace: expose only recently supplier-confirmed stock.
-- Run after sales_desk_v1.sql and supplier_desk_v1.sql in the existing Garage Operations project.
-- Also repairs the country-aware public enquiry insert policy.
alter table public.sb_sales_leads add column if not exists country text not null default 'Kenya';
drop policy if exists sb_sales_leads_public_insert on public.sb_sales_leads;
create policy sb_sales_leads_public_insert on public.sb_sales_leads for insert to anon,authenticated
 with check(length(trim(customer_name)) between 2 and 120
 and length(trim(phone)) between 7 and 30
 and length(trim(coalesce(country,'Kenya'))) between 2 and 80
 and length(trim(truck_make)) between 1 and 100
 and length(trim(part_needed)) between 2 and 200
 and contact_consent is true);
grant insert on public.sb_sales_leads to anon,authenticated;
grant usage on schema public to anon,authenticated;
create or replace function public.sb_public_verified_parts()
returns table(
 id uuid,supplier_id uuid,supplier_name text,country text,town text,
 truck_make text,truck_model text,part_name text,part_number text,description text,
 price numeric,currency text,quantity integer,item_condition text,
 product_url text,image_url text,last_verified_at timestamptz,category text
)
language sql
stable
security definer
set search_path=public,pg_temp
as $$
 select i.id,i.supplier_id,s.business_name,s.country,s.town,
        i.truck_make,i.truck_model,i.part_name,i.part_number,i.description,
        i.price,i.currency,i.quantity,i.item_condition,i.product_url,i.image_url,
        i.last_verified_at,
        null::text as category
 from public.sb_supplier_inventory i
 join public.sb_suppliers s on s.id=i.supplier_id
 where s.verification_status='verified'
   and i.availability_status='in_stock'
   and i.quantity>0
   and i.last_verified_at is not null
   and i.last_verified_at >= now()-interval '24 hours'
 order by i.last_verified_at desc;
$$;
revoke all on function public.sb_public_verified_parts() from public;
grant execute on function public.sb_public_verified_parts() to anon,authenticated;
