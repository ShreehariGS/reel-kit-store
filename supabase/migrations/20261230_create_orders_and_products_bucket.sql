-- 1. Orders table replacing private/orders.json
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(trim(email)) > 3 and position('@' in email) > 1),
  payment_id text not null unique,
  licence text not null unique,
  download_token text not null unique,
  file_name text not null default 'realistic-3d-explainers.skill.zip',
  file_size integer,
  amount integer not null default 499 check (amount >= 0),
  currency text not null default 'INR',
  payment_status text not null default 'demo' check (payment_status in ('demo', 'paid', 'refunded')),
  created_at timestamptz not null default now()
);

-- Fast case-insensitive lookup for "Download again"
create index if not exists orders_email_payment_id_idx
  on public.orders (lower(email), lower(payment_id));

-- Strictly lock down orders: only Edge Functions using the secret key may access rows
alter table public.orders enable row level security;
revoke all on table public.orders from anon, authenticated;

-- 2. Private Storage bucket for the paid digital product ZIP
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'products',
  'products',
  false,
  52428800,
  array['application/zip', 'application/x-zip-compressed', 'application/octet-stream']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
