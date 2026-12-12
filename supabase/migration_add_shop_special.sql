alter table public.shops add column if not exists special_is_active boolean not null default true;
alter table public.shops add column if not exists special_title text not null default 'Jollof Combo Deals';
alter table public.shops add column if not exists special_minimum_order numeric not null default 100 check (special_minimum_order >= 0);
alter table public.shops add column if not exists special_image_url text default '/images/jollof.jpg';
