-- Each quote has a trade (see src/lib/trades.ts), shown as its icon.
alter table public.quotes add column if not exists trade text not null default 'general';
