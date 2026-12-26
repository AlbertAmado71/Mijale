-- Contractor Plus: photo estimates and satellite roof / yard measurement for contractors.
-- plus_until is server-managed (RevenueCat webhook), like pro_until.
alter table public.profiles add column if not exists plus_until timestamptz;

-- True for contractors during the free trial or while Contractor Plus is active.
create or replace function public.has_plus(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user
      and p.role = 'contractor'
      and (p.trial_ends_at > now() or coalesce(p.plus_until, '-infinity') > now())
  );
$$;

-- Plus includes everything in the regular plan.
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
      and (p.trial_ends_at > now()
        or coalesce(p.pro_until, '-infinity') > now()
        or coalesce(p.plus_until, '-infinity') > now())
  );
$$;

-- Fair-use log of Plus features (photo estimates, property measurements).
create table if not exists public.plus_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('photo', 'measure')),
  created_at timestamptz not null default now()
);
create index if not exists plus_usage_user_kind_time on public.plus_usage (user_id, kind, created_at);
alter table public.plus_usage enable row level security;
-- No policies: only the functions below (security definer) touch this table.

-- Checks whether the signed-in user may use a Plus feature now.
-- Returns 'ok', 'plus_required' or 'limit' (p_limit uses already in the last 30 days).
create or replace function public.plus_check(p_kind text, p_limit int)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  n int;
begin
  if auth.uid() is null or not public.has_plus(auth.uid()) then
    return 'plus_required';
  end if;
  select count(*) into n from public.plus_usage
    where user_id = auth.uid() and kind = p_kind and created_at > now() - interval '30 days';
  return case when n >= p_limit then 'limit' else 'ok' end;
end;
$$;

-- Records one successful use of a Plus feature by the signed-in user.
create or replace function public.plus_record(p_kind text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.plus_usage (user_id, kind)
  select auth.uid(), p_kind where auth.uid() is not null and p_kind in ('photo', 'measure');
$$;

revoke all on function public.plus_check(text, int) from public, anon;
revoke all on function public.plus_record(text) from public, anon;
grant execute on function public.plus_check(text, int) to authenticated;
grant execute on function public.plus_record(text) to authenticated;
grant execute on function public.has_plus(uuid) to authenticated;
