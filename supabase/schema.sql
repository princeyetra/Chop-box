create extension if not exists pgcrypto;

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  logo_url text,
  is_open boolean default true,
  telegram_chat_id text not null,
  pin_code text default '1234',
  whatsapp_phone text,
  delivery_fee numeric default 15,
  special_is_active boolean not null default true,
  special_title text not null default 'Jollof Combo Deals',
  special_minimum_order numeric not null default 100 check (special_minimum_order >= 0),
  special_image_url text default '/images/jollof.jpg',
  sms_enabled boolean default false,
  owner_phone text
);

alter table public.shops add column if not exists special_is_active boolean not null default true;
alter table public.shops add column if not exists special_title text not null default 'Jollof Combo Deals';
alter table public.shops add column if not exists special_minimum_order numeric not null default 100 check (special_minimum_order >= 0);
alter table public.shops add column if not exists special_image_url text default '/images/jollof.jpg';
alter table public.shops add column if not exists sms_enabled boolean default false;
alter table public.shops add column if not exists owner_phone text;

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete cascade not null,
  name text not null,
  description text,
  price numeric not null check (price >= 0),
  category text not null,
  image_url text,
  addons jsonb default '[]'::jsonb,
  is_available boolean default true
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  shop_id uuid references public.shops(id) not null,
  customer_name text not null,
  customer_phone text not null,
  delivery_landmark text not null,
  items jsonb not null,
  total_amount numeric not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('momo', 'cod')),
  payment_reference text,
  payment_status text default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  order_status text default 'received' check (order_status in ('received', 'preparing', 'out_for_delivery', 'delivered')),
  created_at timestamptz default now()
);

create index if not exists menu_items_shop_id_idx on public.menu_items(shop_id);
create index if not exists orders_shop_created_idx on public.orders(shop_id, created_at desc);
create index if not exists orders_order_code_idx on public.orders(order_code);
create unique index if not exists orders_payment_reference_unique_idx
  on public.orders(payment_reference) where payment_reference is not null;

alter table public.shops enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.shops, public.menu_items, public.orders to service_role;

insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public can read menu images" on storage.objects;
create policy "Public can read menu images"
on storage.objects for select
using (bucket_id = 'menu-images');
