-- Safety features required for apps with user-generated content (App Store guideline 1.2):
-- terms acceptance, reporting objectionable content, and blocking abusive users.

-- ---------------------------------------------------------------------------
-- Terms acceptance
-- ---------------------------------------------------------------------------
alter table public.profiles add column terms_accepted_at timestamptz;

-- Sign-up sends terms_accepted = 'true' in the user metadata once the box is checked.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, language, terms_accepted_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'worker' then 'worker' else 'contractor' end,
    case when new.raw_user_meta_data ->> 'language' = 'en' then 'en' else 'es' end,
    case when new.raw_user_meta_data ->> 'terms_accepted' = 'true' then now() end
  );
  return new;
end;
$$;

-- For accounts created before terms were required.
create or replace function public.accept_terms()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  update public.profiles set terms_accepted_at = now() where id = auth.uid();
end;
$$;
revoke all on function public.accept_terms() from public, anon;
grant execute on function public.accept_terms() to authenticated;

-- ---------------------------------------------------------------------------
-- Blocking
-- ---------------------------------------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  -- Saved at block time so the blocker can see who they blocked without reading the other profile.
  blocked_name text not null default '',
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;

create policy "users see their blocks" on public.blocks
  for select using (blocker_id = auth.uid());
create policy "users block others" on public.blocks
  for insert with check (blocker_id = auth.uid());
create policy "users unblock" on public.blocks
  for delete using (blocker_id = auth.uid());

-- True when a has blocked b. Security definer so policies can check the other user's blocks.
create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.blocks where blocker_id = a and blocked_id = b);
$$;
revoke all on function public.is_blocked(uuid, uuid) from public, anon;
grant execute on function public.is_blocked(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete set null,
  job_id uuid references public.jobs (id) on delete set null,
  application_id uuid references public.applications (id) on delete set null,
  reason text not null check (reason in ('offensive', 'spam', 'scam', 'other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'removed')),
  created_at timestamptz not null default now(),
  check (job_id is not null or application_id is not null or reported_user_id is not null)
);
create index reports_open_idx on public.reports (status, created_at desc);
alter table public.reports enable row level security;

-- Users file reports and can see their own; review happens in the Supabase dashboard.
create policy "users file reports" on public.reports
  for insert with check (reporter_id = auth.uid());
create policy "users see their own reports" on public.reports
  for select using (reporter_id = auth.uid());

-- A job reported by 3 or more different users is hidden from everyone but its owner
-- until it is reviewed (set the reports' status to 'reviewed' to show it again).
create or replace function public.job_hidden_by_reports(p_job uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select count(distinct reporter_id) >= 3
  from public.reports
  where job_id = p_job and status = 'open';
$$;
revoke all on function public.job_hidden_by_reports(uuid) from public, anon;
grant execute on function public.job_hidden_by_reports(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Hide blocked users' and reported content
-- ---------------------------------------------------------------------------
drop policy "anyone signed in can read jobs" on public.jobs;
create policy "anyone signed in can read jobs" on public.jobs
  for select to authenticated using (
    owner_id = auth.uid()
    or (
      status = 'open'
      and not public.is_blocked(auth.uid(), owner_id)
      and not public.is_blocked(owner_id, auth.uid())
      and not exists (select 1 from public.reports r where r.job_id = jobs.id and r.reporter_id = auth.uid())
      and not public.job_hidden_by_reports(id)
    )
  );

drop policy "worker or job owner can read" on public.applications;
create policy "worker or job owner can read" on public.applications
  for select using (
    worker_id = auth.uid()
    or (
      exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid())
      and not public.is_blocked(auth.uid(), worker_id)
    )
  );

-- A worker the contractor blocked can't apply to that contractor's jobs.
drop policy "workers with access apply" on public.applications;
create policy "workers with access apply" on public.applications
  for insert with check (
    worker_id = auth.uid()
    and public.has_access(auth.uid())
    and public.user_role(auth.uid()) = 'worker'
    and not exists (
      select 1 from public.jobs j where j.id = job_id and public.is_blocked(j.owner_id, auth.uid())
    )
  );

-- Blocked users (either direction) can't get each other's contact phone.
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
    and auth.uid() is not null
    and (
      j.owner_id = auth.uid()
      or (
        public.has_access(auth.uid())
        and not public.is_blocked(auth.uid(), j.owner_id)
        and not public.is_blocked(j.owner_id, auth.uid())
      )
    );
$$;
