-- Contractor letterhead: business contact details and a logo printed on every quote PDF.

alter table public.profiles
  add column if not exists business_address text not null default '',
  add column if not exists business_email text not null default '',
  add column if not exists website text not null default '';

grant update (business_address, business_email, website) on public.profiles to authenticated;

-- The logo is a small, already-resized image stored as a data URL (data:image/png;base64,...).
-- One row per user, private to its owner, removed with the account (cascade from profiles).
create table if not exists public.business_logos (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  data_url text not null
    check (data_url ~ '^data:image/(png|jpeg);base64,' and length(data_url) <= 1000000),
  updated_at timestamptz not null default now()
);

alter table public.business_logos enable row level security;

create policy "read own logo" on public.business_logos
  for select using (owner_id = auth.uid());
create policy "add own logo" on public.business_logos
  for insert with check (owner_id = auth.uid());
create policy "change own logo" on public.business_logos
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "remove own logo" on public.business_logos
  for delete using (owner_id = auth.uid());
