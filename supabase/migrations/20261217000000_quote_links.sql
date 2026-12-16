-- Shareable quote links: the contractor texts the customer a link; the customer views the
-- quote on a web page (no account) and approves or declines it.
-- Access is by an unguessable random token only; the page calls the two functions below.

alter table public.quotes
  add column if not exists share_token uuid not null default gen_random_uuid(),
  add column if not exists viewed_at timestamptz,
  add column if not exists responded_at timestamptz,
  add column if not exists response_name text not null default '',
  add column if not exists response_note text not null default '';

create unique index if not exists quotes_share_token_idx on public.quotes (share_token);

-- What the customer page shows. Records the first time the customer opens it.
create or replace function public.get_shared_quote(p_token uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  q public.quotes;
  p public.profiles;
  v_logo text;
begin
  select * into q from public.quotes where share_token = p_token;
  if not found then
    return null;
  end if;
  select * into p from public.profiles where id = q.owner_id;
  select data_url into v_logo from public.business_logos where owner_id = q.owner_id;

  if q.viewed_at is null then
    update public.quotes set viewed_at = now() where id = q.id;
  end if;

  return json_build_object(
    'quote_number', q.quote_number,
    'customer_name', q.customer_name,
    'customer_phone', q.customer_phone,
    'customer_email', q.customer_email,
    'job_address', q.job_address,
    'trade', q.trade,
    'title', q.title,
    'title_tr', q.title_tr,
    'notes', q.notes,
    'notes_tr', q.notes_tr,
    'items', q.items,
    'tax_rate', q.tax_rate,
    'valid_days', q.valid_days,
    'source_lang', q.source_lang,
    'target_lang', q.target_lang,
    'status', q.status,
    'created_at', q.created_at,
    'responded_at', q.responded_at,
    'response_name', q.response_name,
    'contractor', json_build_object(
      'business_name', coalesce(nullif(p.business_name, ''), p.full_name),
      'phone', p.phone,
      'email', coalesce(nullif(p.business_email, ''), p.email),
      'business_address', p.business_address,
      'website', p.website,
      'license_number', p.license_number
    ),
    'logo', v_logo
  );
end;
$$;

-- The customer's answer. Only once, and only while the quote is still valid.
create or replace function public.respond_to_quote(
  p_token uuid,
  p_accept boolean,
  p_name text,
  p_note text default ''
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  q public.quotes;
  v_name text := left(btrim(coalesce(p_name, '')), 120);
begin
  select * into q from public.quotes where share_token = p_token for update;
  if not found then
    raise exception 'QUOTE_NOT_FOUND';
  end if;
  if q.status in ('accepted', 'declined') then
    raise exception 'ALREADY_ANSWERED';
  end if;
  if now() > q.created_at + make_interval(days => coalesce(q.valid_days, 30)) then
    raise exception 'QUOTE_EXPIRED';
  end if;
  if length(v_name) < 2 then
    raise exception 'NAME_REQUIRED';
  end if;

  update public.quotes
     set status = case when p_accept then 'accepted' else 'declined' end,
         responded_at = now(),
         response_name = v_name,
         response_note = left(btrim(coalesce(p_note, '')), 1000),
         viewed_at = coalesce(viewed_at, now())
   where id = q.id;

  return case when p_accept then 'accepted' else 'declined' end;
end;
$$;

revoke all on function public.get_shared_quote(uuid) from public;
revoke all on function public.respond_to_quote(uuid, boolean, text, text) from public;
grant execute on function public.get_shared_quote(uuid) to anon, authenticated;
grant execute on function public.respond_to_quote(uuid, boolean, text, text) to anon, authenticated;
