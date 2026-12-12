alter table public.shops add column if not exists sms_enabled boolean default false;
alter table public.shops add column if not exists owner_phone text;
