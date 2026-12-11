-- MiJale schema: profiles, quotes, job postings, applications.
-- Access rules (trial / subscription) are enforced here with row-level security,
-- so they hold even if someone bypasses the mobile app.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role text not null check (role in ('contractor', 'worker')),
  language text not null default 'es' check (language in ('es', 'en')),
  phone text not null default '',
  business_name text not null default '',
  license_number text not null default '',
  trades text[] not null default '{}',
  city text not null default '',
  zip text not null default '',
  created_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  pro_until timestamptz
);

alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select using (id = auth.uid());

create policy "update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Users may only change these columns; role, trial_ends_at and pro_until are server-managed.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, language, phone, business_name, license_number, trades, city, zip)
  on public.profiles to authenticated;

-- Create the profile (and start the free trial) when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, language)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'worker' then 'worker' else 'contractor' end,
    case when new.raw_user_meta_data ->> 'language' = 'en' then 'en' else 'es' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True while the user's free trial is running or their subscription is active.
create or replace function public.has_access(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user
      and (p.trial_ends_at > now() or coalesce(p.pro_until, '-infinity') > now())
  );
$$;

create or replace function public.user_role(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = p_user;
$$;

-- ---------------------------------------------------------------------------
-- Quotes (contractors)
-- ---------------------------------------------------------------------------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  quote_number int not null default 0,
  customer_name text not null,
  customer_email text not null default '',
  customer_phone text not null default '',
  job_address text not null default '',
  title text not null,
  title_tr text not null default '',
  notes text not null default '',
  notes_tr text not null default '',
  items jsonb not null default '[]',
  tax_rate numeric not null default 0,
  valid_days int not null default 30,
  source_lang text not null default 'es' check (source_lang in ('es', 'en')),
  target_lang text not null default 'en' check (target_lang in ('es', 'en')),
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create index quotes_owner_idx on public.quotes (owner_id, created_at desc);

create or replace function public.next_quote_number()
returns trigger
language plpgsql
as $$
begin
  select coalesce(max(quote_number), 1000) + 1 into new.quote_number
  from public.quotes where owner_id = new.owner_id;
  return new;
end;
$$;

create trigger quotes_number before insert on public.quotes
  for each row execute function public.next_quote_number();

alter table public.quotes enable row level security;

create policy "read own quotes" on public.quotes
  for select using (owner_id = auth.uid());
create policy "create quotes with access" on public.quotes
  for insert with check (
    owner_id = auth.uid() and public.has_access(auth.uid()) and public.user_role(auth.uid()) = 'contractor'
  );
create policy "update own quotes with access" on public.quotes
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid() and public.has_access(auth.uid()));
create policy "delete own quotes" on public.quotes
  for delete using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Job postings
-- ---------------------------------------------------------------------------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  owner_name text not null default '',
  title text not null,
  title_tr text not null default '',
  description text not null,
  description_tr text not null default '',
  source_lang text not null default 'es' check (source_lang in ('es', 'en')),
  trade text not null,
  pay_rate numeric not null default 0,
  pay_type text not null default 'hour' check (pay_type in ('hour', 'day', 'job')),
  city text not null,
  state text not null default '',
  zip text not null default '',
  lat double precision,
  lng double precision,
  start_date text not null default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index jobs_open_idx on public.jobs (status, created_at desc);
create index jobs_geo_idx on public.jobs (lat, lng);

alter table public.jobs enable row level security;

create policy "anyone signed in can read jobs" on public.jobs
  for select to authenticated using (status = 'open' or owner_id = auth.uid());
create policy "contractors with access post jobs" on public.jobs
  for insert with check (
    owner_id = auth.uid() and public.has_access(auth.uid()) and public.user_role(auth.uid()) = 'contractor'
  );
create policy "owners update jobs" on public.jobs
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners delete jobs" on public.jobs
  for delete using (owner_id = auth.uid());

-- Contact phone lives apart so it can be gated behind the subscription.
create table public.job_contacts (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  phone text not null default ''
);
alter table public.job_contacts enable row level security;

create policy "owners manage contacts" on public.job_contacts
  for all
  using (exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid()))
  with check (exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid()));

create or replace function public.get_job_contact(p_job_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select c.phone
  from public.job_contacts c
  join public.jobs j on j.id = c.job_id
  where c.job_id = p_job_id
    and (j.owner_id = auth.uid() or public.has_access(auth.uid()));
$$;

-- Search open jobs near a point (miles), or by city/ZIP text when no point is given.
create or replace function public.search_jobs(
  p_lat double precision,
  p_lng double precision,
  p_radius_miles double precision default 25,
  p_trade text default null,
  p_text text default null
)
returns setof jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with scored as (
    select j,
      case
        when p_lat is null or p_lng is null or j.lat is null or j.lng is null then null
        else round((3958.8 * 2 * asin(sqrt(
          power(sin(radians(j.lat - p_lat) / 2), 2) +
          cos(radians(p_lat)) * cos(radians(j.lat)) * power(sin(radians(j.lng - p_lng) / 2), 2)
        )))::numeric, 1)
      end as distance_miles
    from public.jobs j
    where j.status = 'open'
      and (p_trade is null or j.trade = p_trade)
  )
  select to_jsonb(s.j) || jsonb_build_object('distance_miles', s.distance_miles)
  from scored s
  where
    case
      when p_lat is not null and p_lng is not null then s.distance_miles <= p_radius_miles
      when p_text is not null then (s.j).city ilike '%' || p_text || '%' or (s.j).zip like p_text || '%'
      else true
    end
  order by s.distance_miles nulls last, (s.j).created_at desc
  limit 200;
$$;

-- ---------------------------------------------------------------------------
-- Applications (workers -> job postings)
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  worker_name text not null default '',
  worker_phone text not null default '',
  message text not null default '',
  message_tr text not null default '',
  source_lang text not null default 'es' check (source_lang in ('es', 'en')),
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);
alter table public.applications enable row level security;

create policy "workers with access apply" on public.applications
  for insert with check (
    worker_id = auth.uid() and public.has_access(auth.uid()) and public.user_role(auth.uid()) = 'worker'
  );
create policy "worker or job owner can read" on public.applications
  for select using (
    worker_id = auth.uid()
    or exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid())
  );
create policy "workers withdraw" on public.applications
  for delete using (worker_id = auth.uid());
