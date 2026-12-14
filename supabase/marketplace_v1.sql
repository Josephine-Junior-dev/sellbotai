-- SELLBOT AI marketplace foundation. Additive migration: preserves existing sb_ tables.
create extension if not exists pgcrypto;
create table if not exists public.sb_sellers(
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
 business_name text not null, phone text, email text, town text, county text, description text,
 verification_status text not null default 'pending' check(verification_status in ('pending','approved','rejected','suspended')),
 created_at timestamptz not null default now()
);
create table if not exists public.sb_vehicle_makes(id bigserial primary key, name text not null unique);
create table if not exists public.sb_vehicle_models(id bigserial primary key, make_id bigint not null references public.sb_vehicle_makes(id) on delete cascade, name text not null, unique(make_id,name));
create table if not exists public.sb_part_categories(id bigserial primary key, name text not null unique, slug text not null unique);
create table if not exists public.sb_marketplace_products(
 id uuid primary key default gen_random_uuid(), seller_id uuid not null references public.sb_sellers(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, title text not null, description text,
 category_id bigint references public.sb_part_categories(id), part_number text, condition text not null default 'New' check(condition in ('New','Used','Refurbished')),
 quality text not null default 'Aftermarket' check(quality in ('Genuine/OEM','Aftermarket','Unknown')),
 price_kes numeric(14,2) not null check(price_kes>0), stock integer not null default 0 check(stock>=0),
 image_url text, location text, status text not null default 'pending' check(status in ('pending','published','rejected','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.sb_product_fitments(
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.sb_marketplace_products(id) on delete cascade,
 make_id bigint not null references public.sb_vehicle_makes(id), model_id bigint references public.sb_vehicle_models(id),
 year_from integer, year_to integer, engine text, unique(product_id,make_id,model_id,year_from,year_to,engine)
);
create table if not exists public.sb_marketplace_orders(
 id uuid primary key default gen_random_uuid(), customer_user_id uuid not null references auth.users(id),
 customer_name text not null, phone text not null, delivery_address text not null, town text not null,
 payment_method text not null check(payment_method in ('Cash on delivery','M-Pesa on delivery')),
 order_status text not null default 'pending' check(order_status in ('pending','confirmed','processing','dispatched','delivered','cancelled','returned')),
 payment_status text not null default 'unverified' check(payment_status in ('unverified','verified','refunded')),
 subtotal_kes numeric(14,2) not null, delivery_fee_kes numeric(14,2) not null default 0,
 total_kes numeric(14,2) not null, created_at timestamptz not null default now()
);
create table if not exists public.sb_marketplace_order_items(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.sb_marketplace_orders(id) on delete cascade,
 product_id uuid references public.sb_marketplace_products(id) on delete set null,
 seller_id uuid not null references public.sb_sellers(id), product_title text not null,
 unit_price_kes numeric(14,2) not null, quantity integer not null check(quantity>0), line_total_kes numeric(14,2) not null
);
create table if not exists public.sb_marketplace_reviews(
 id uuid primary key default gen_random_uuid(), order_item_id uuid not null unique references public.sb_marketplace_order_items(id) on delete cascade,
 customer_user_id uuid not null references auth.users(id), rating integer not null check(rating between 1 and 5), review text,
 created_at timestamptz not null default now()
);
create index if not exists sb_mp_products_search_idx on public.sb_marketplace_products(status,category_id);
create index if not exists sb_mp_fitments_make_model_idx on public.sb_product_fitments(make_id,model_id);
create index if not exists sb_mp_orders_customer_idx on public.sb_marketplace_orders(customer_user_id,created_at desc);
create index if not exists sb_mp_order_items_seller_idx on public.sb_marketplace_order_items(seller_id);
insert into public.sb_vehicle_makes(name) values
('Sinotruk / HOWO'),('Scania'),('Volvo Trucks'),('Mercedes-Benz Trucks'),('Isuzu'),('Mitsubishi Fuso'),('Hino'),('FAW'),('MAN'),('UD Trucks'),('Tata'),('Shacman'),('Foton'),('Ashok Leyland'),('Iveco'),('Renault Trucks'),('DAF'),('Beiben'),('Dongfeng')
on conflict(name) do nothing;
insert into public.sb_vehicle_models(make_id,name)
select m.id,v.model from public.sb_vehicle_makes m join (values
('Sinotruk / HOWO','HOWO TX 300'),('Sinotruk / HOWO','HOWO TX 340'),('Sinotruk / HOWO','HOWO TX 400'),('Sinotruk / HOWO','HOWO TX 440'),('Sinotruk / HOWO','HOWO TX 460'),('Sinotruk / HOWO','HOWO NX'),('Sinotruk / HOWO','HOWO MAX'),('Sinotruk / HOWO','HOWO H2'),('Sinotruk / HOWO','HOWO H3'),('Scania','P-series'),('Scania','G-series'),('Scania','R-series'),('Scania','S-series'),('Volvo Trucks','FH'),('Volvo Trucks','FM'),('Volvo Trucks','FMX'),('Mercedes-Benz Trucks','Actros'),('Mercedes-Benz Trucks','Arocs'),('Mercedes-Benz Trucks','Atego'),('Isuzu','F-series'),('Isuzu','Giga'),('Mitsubishi Fuso','Fighter'),('Mitsubishi Fuso','Canter'),('Hino','500 Series'),('Hino','700 Series'),('FAW','JH6'),('FAW','J6'),('MAN','TGX'),('MAN','TGS'),('UD Trucks','Quon'),('UD Trucks','Croner'),('Tata','Prima'),('Shacman','X3000'),('Shacman','F3000'),('Foton','Auman'),('Ashok Leyland','Captain'),('Iveco','Stralis'),('Renault Trucks','T-series'),('DAF','XF'),('Beiben','V3'),('Dongfeng','KL')
) v(make,model) on m.name=v.make on conflict(make_id,name) do nothing;
insert into public.sb_part_categories(name,slug) values
('Engine parts','engine'),('Gearbox & transmission','gearbox'),('Clutch','clutch'),('Brakes','brakes'),('Suspension & steering','suspension'),('Differential & axles','axles'),('Electrical & sensors','electrical'),('Filters','filters'),('Turbochargers','turbo'),('Cooling & radiators','cooling'),('Cabin & interior - all parts','cabin'),('Body & exterior','body'),('Lights & mirrors','lights'),('Wheels & tyres','wheels'),('Fuel system','fuel'),('Exhaust system','exhaust'),('Tools & accessories','accessories')
on conflict(slug) do nothing;
alter table public.sb_sellers enable row level security;
alter table public.sb_vehicle_makes enable row level security;
alter table public.sb_vehicle_models enable row level security;
alter table public.sb_part_categories enable row level security;
alter table public.sb_marketplace_products enable row level security;
alter table public.sb_product_fitments enable row level security;
alter table public.sb_marketplace_orders enable row level security;
alter table public.sb_marketplace_order_items enable row level security;
alter table public.sb_marketplace_reviews enable row level security;
drop policy if exists sb_sellers_owner on public.sb_sellers;
create policy sb_sellers_owner on public.sb_sellers for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists sb_vehicle_makes_read on public.sb_vehicle_makes;
create policy sb_vehicle_makes_read on public.sb_vehicle_makes for select to anon,authenticated using(true);
drop policy if exists sb_vehicle_models_read on public.sb_vehicle_models;
create policy sb_vehicle_models_read on public.sb_vehicle_models for select to anon,authenticated using(true);
drop policy if exists sb_part_categories_read on public.sb_part_categories;
create policy sb_part_categories_read on public.sb_part_categories for select to anon,authenticated using(true);
drop policy if exists sb_products_public_read on public.sb_marketplace_products;
create policy sb_products_public_read on public.sb_marketplace_products for select to anon,authenticated using(status='published');
drop policy if exists sb_products_owner_all on public.sb_marketplace_products;
create policy sb_products_owner_all on public.sb_marketplace_products for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(select 1 from public.sb_sellers s where s.id=seller_id and s.user_id=auth.uid()));
drop policy if exists sb_fitments_public_read on public.sb_product_fitments;
create policy sb_fitments_public_read on public.sb_product_fitments for select to anon,authenticated using(exists(select 1 from public.sb_marketplace_products p where p.id=product_id and p.status='published'));
drop policy if exists sb_fitments_owner_all on public.sb_product_fitments;
create policy sb_fitments_owner_all on public.sb_product_fitments for all to authenticated using(exists(select 1 from public.sb_marketplace_products p where p.id=product_id and p.user_id=auth.uid())) with check(exists(select 1 from public.sb_marketplace_products p where p.id=product_id and p.user_id=auth.uid()));
drop policy if exists sb_orders_customer_read on public.sb_marketplace_orders;
create policy sb_orders_customer_read on public.sb_marketplace_orders for select to authenticated using(customer_user_id=auth.uid());
drop policy if exists sb_order_items_customer_read on public.sb_marketplace_order_items;
create policy sb_order_items_customer_read on public.sb_marketplace_order_items for select to authenticated using(exists(select 1 from public.sb_marketplace_orders o where o.id=order_id and o.customer_user_id=auth.uid()));
drop policy if exists sb_order_items_seller_read on public.sb_marketplace_order_items;
create policy sb_order_items_seller_read on public.sb_marketplace_order_items for select to authenticated using(exists(select 1 from public.sb_sellers s where s.id=seller_id and s.user_id=auth.uid()));
drop policy if exists sb_reviews_read on public.sb_marketplace_reviews;
create policy sb_reviews_read on public.sb_marketplace_reviews for select to anon,authenticated using(true);
grant select on public.sb_vehicle_makes,public.sb_vehicle_models,public.sb_part_categories,public.sb_marketplace_products,public.sb_product_fitments,public.sb_marketplace_reviews to anon,authenticated;
grant select,insert,update,delete on public.sb_sellers,public.sb_marketplace_products,public.sb_product_fitments to authenticated;
grant select on public.sb_marketplace_orders,public.sb_marketplace_order_items to authenticated;
grant usage,select on all sequences in schema public to anon,authenticated;
-- Secure order creation: server-side prices and stock are authoritative; customer cannot set totals.
create or replace function public.sb_create_marketplace_order(p_customer_name text,p_phone text,p_address text,p_town text,p_payment text,p_items jsonb,p_delivery_fee numeric default 0)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_order uuid; v_subtotal numeric(14,2):=0; v_item jsonb; v_product public.sb_marketplace_products%rowtype; v_qty integer; v_total numeric(14,2);
begin
 if auth.uid() is null then raise exception 'Sign in before checkout'; end if;
 if length(trim(coalesce(p_customer_name,'')))<2 or length(trim(coalesce(p_phone,'')))<7 or length(trim(coalesce(p_address,'')))<5 or length(trim(coalesce(p_town,'')))<2 then raise exception 'Complete customer and delivery details'; end if;
 if p_payment not in ('Cash on delivery','M-Pesa on delivery') then raise exception 'Unsupported payment method'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'Cart is empty'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  if v_qty<1 or v_qty>100 then raise exception 'Invalid quantity'; end if;
  select * into v_product from public.sb_marketplace_products where id=(v_item->>'product_id')::uuid and status='published' for update;
  if not found then raise exception 'A product is no longer available'; end if;
  if v_product.stock<v_qty then raise exception 'Insufficient stock for %',v_product.title; end if;
  v_subtotal:=v_subtotal+(v_product.price_kes*v_qty);
 end loop;
 v_total:=v_subtotal+greatest(coalesce(p_delivery_fee,0),0);
 insert into public.sb_marketplace_orders(customer_user_id,customer_name,phone,delivery_address,town,payment_method,subtotal_kes,delivery_fee_kes,total_kes)
 values(auth.uid(),trim(p_customer_name),trim(p_phone),trim(p_address),trim(p_town),p_payment,v_subtotal,greatest(coalesce(p_delivery_fee,0),0),v_total) returning id into v_order;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.sb_marketplace_products where id=(v_item->>'product_id')::uuid for update;
  insert into public.sb_marketplace_order_items(order_id,product_id,seller_id,product_title,unit_price_kes,quantity,line_total_kes)
  values(v_order,v_product.id,v_product.seller_id,v_product.title,v_product.price_kes,v_qty,v_product.price_kes*v_qty);
  update public.sb_marketplace_products set stock=stock-v_qty where id=v_product.id;
 end loop;
 return v_order;
end $$;
revoke all on function public.sb_create_marketplace_order(text,text,text,text,text,jsonb,numeric) from public;
grant execute on function public.sb_create_marketplace_order(text,text,text,text,text,jsonb,numeric) to authenticated;


-- Tighten seller/admin permissions. Only a trusted project admin can approve sellers/listings.
create or replace function public.sb_protect_marketplace_moderation()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare is_admin boolean := coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false);
begin
 if tg_table_name='sb_sellers' then
  if tg_op='INSERT' then new.verification_status:='pending';
  elsif not is_admin then new.verification_status:=old.verification_status; end if;
 elsif tg_table_name='sb_marketplace_products' then
  if tg_op='INSERT' then new.status:='pending';
  elsif not is_admin then new.status:=old.status; end if;
 end if;
 return new;
end $$;
drop trigger if exists sb_seller_moderation_guard on public.sb_sellers;
create trigger sb_seller_moderation_guard before insert or update on public.sb_sellers for each row execute function public.sb_protect_marketplace_moderation();
drop trigger if exists sb_product_moderation_guard on public.sb_marketplace_products;
create trigger sb_product_moderation_guard before insert or update on public.sb_marketplace_products for each row execute function public.sb_protect_marketplace_moderation();
drop policy if exists sb_products_owner_read on public.sb_marketplace_products;
create policy sb_products_owner_read on public.sb_marketplace_products for select to authenticated using(user_id=auth.uid());
drop policy if exists sb_orders_seller_read on public.sb_marketplace_orders;
create policy sb_orders_seller_read on public.sb_marketplace_orders for select to authenticated using(exists(select 1 from public.sb_marketplace_order_items i join public.sb_sellers s on s.id=i.seller_id where i.order_id=public.sb_marketplace_orders.id and s.user_id=auth.uid()));
drop policy if exists sb_orders_seller_update on public.sb_marketplace_orders;
create policy sb_orders_seller_update on public.sb_marketplace_orders for update to authenticated using(exists(select 1 from public.sb_marketplace_order_items i join public.sb_sellers s on s.id=i.seller_id where i.order_id=public.sb_marketplace_orders.id and s.user_id=auth.uid())) with check(exists(select 1 from public.sb_marketplace_order_items i join public.sb_sellers s on s.id=i.seller_id where i.order_id=public.sb_marketplace_orders.id and s.user_id=auth.uid()));
revoke update on public.sb_sellers from authenticated;
grant update(business_name,phone,email,town,county,description) on public.sb_sellers to authenticated;
revoke update on public.sb_marketplace_products from authenticated;
grant update(title,description,category_id,part_number,condition,quality,price_kes,stock,image_url,location,updated_at) on public.sb_marketplace_products to authenticated;
grant update(order_status) on public.sb_marketplace_orders to authenticated;
grant select on public.sb_marketplace_orders,public.sb_marketplace_order_items to authenticated;


drop policy if exists sb_sellers_public_for_published on public.sb_sellers;
create policy sb_sellers_public_for_published on public.sb_sellers for select to anon,authenticated using(exists(select 1 from public.sb_marketplace_products p where p.seller_id=public.sb_sellers.id and p.status='published'));
grant select on public.sb_sellers to anon,authenticated;


-- Marketplace moderation is available only to users whose trusted app_metadata.role is "admin".
drop policy if exists sb_admin_sellers_read on public.sb_sellers;
create policy sb_admin_sellers_read on public.sb_sellers for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_admin_sellers_update on public.sb_sellers;
create policy sb_admin_sellers_update on public.sb_sellers for update to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false)) with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_admin_products_read on public.sb_marketplace_products;
create policy sb_admin_products_read on public.sb_marketplace_products for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
drop policy if exists sb_admin_products_update on public.sb_marketplace_products;
create policy sb_admin_products_update on public.sb_marketplace_products for update to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false)) with check(coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false));
grant update(verification_status) on public.sb_sellers to authenticated;
grant update(status) on public.sb_marketplace_products to authenticated;


-- Prevent an administrator from publishing a product until its seller is approved.
create or replace function public.sb_protect_marketplace_moderation()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare is_admin boolean := coalesce(auth.jwt()->'app_metadata'->>'role'='admin',false);
begin
 if tg_table_name='sb_sellers' then
  if tg_op='INSERT' then new.verification_status:='pending';
  elsif not is_admin then new.verification_status:=old.verification_status; end if;
 elsif tg_table_name='sb_marketplace_products' then
  if tg_op='INSERT' then new.status:='pending';
  elsif not is_admin then new.status:=old.status;
  elsif new.status='published' and not exists(select 1 from public.sb_sellers s where s.id=new.seller_id and s.verification_status='approved') then
   raise exception 'Approve this seller before publishing products';
  end if;
 end if;
 return new;
end $$;
