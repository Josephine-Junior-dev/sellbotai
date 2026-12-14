-- TruckParts AI public request fix v2: country-aware customer details and safe public insert.
alter table public.sb_sales_leads
  add column if not exists country text not null default 'Kenya';

-- The browser supplies the UUID itself and does not request INSERT ... RETURNING.
-- Keep public submission limited to customer-provided enquiry fields.
drop policy if exists sb_sales_leads_public_insert on public.sb_sales_leads;
create policy sb_sales_leads_public_insert on public.sb_sales_leads
 for insert to anon, authenticated
 with check (
   length(trim(customer_name)) between 2 and 120
   and length(trim(phone)) between 7 and 30
   and length(trim(coalesce(country,'Kenya'))) between 2 and 80
   and length(trim(truck_make)) between 1 and 100
   and length(trim(part_needed)) between 2 and 200
   and contact_consent is true
 );

grant insert on public.sb_sales_leads to anon, authenticated;
grant usage on schema public to anon, authenticated;
