create table public.reports (
  id uuid primary key default gen_random_uuid(),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id),
  email text not null check (length(email) <= 254),
  company text check (length(company) <= 100),
  role text check (length(role) <= 80),
  spend_band text check (spend_band in ('under-500', '500-2k', '2k-10k', '10k-plus')),
  intent text not null check (intent in ('report', 'alerts', 'call')),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (report_id, email, intent)
);

create table public.request_limits (
  scope text not null,
  client_hash text not null,
  bucket timestamptz not null,
  hits integer not null,
  primary key (scope, client_hash, bucket)
);
create index request_limits_bucket on public.request_limits (bucket);

create table public.intake_budget (
  day date primary key,
  reserved_microusd integer not null check (reserved_microusd between 0 and 4800000)
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.request_limits enable row level security;
alter table public.intake_budget enable row level security;

revoke all on public.reports, public.leads, public.request_limits, public.intake_budget from public, anon, authenticated;
grant select, insert on public.reports to service_role;
grant select, insert, update on public.leads to service_role;
grant select, insert, update, delete on public.request_limits to service_role;
grant select, insert, update on public.intake_budget to service_role;

create function public.take_request_slot(p_scope text, p_client_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare
  current_bucket timestamptz := date_trunc('hour', statement_timestamp(), 'UTC');
  hit_limit integer := case p_scope when 'intake' then 8 when 'lead' then 5 when 'share' then 20 end;
  accepted integer;
begin
  if hit_limit is null or p_client_hash !~ '^[0-9a-f]{64}$' then return false; end if;

  insert into public.request_limits as limits (scope, client_hash, bucket, hits)
  values (p_scope, p_client_hash, current_bucket, 1)
  on conflict (scope, client_hash, bucket) do update set hits = limits.hits + 1
  where limits.hits < hit_limit
  returning hits into accepted;

  return accepted is not null;
end;
$$;

create function public.reserve_intake()
returns boolean language plpgsql set search_path = '' as $$
declare
  utc_now timestamp := clock_timestamp() at time zone 'UTC';
  budget_day date := utc_now::date;
  reserved integer;
begin
  -- Avoid admitting timed calls across the UTC boundary. No external call runs in this transaction.
  if utc_now::time >= time '23:55:00' then return false; end if;

  insert into public.intake_budget as budget (day, reserved_microusd)
  values (budget_day, 240000)
  on conflict (day) do update set reserved_microusd = budget.reserved_microusd + 240000
  where budget.reserved_microusd <= 4800000 - 240000
  returning reserved_microusd into reserved;

  return reserved is not null;
end;
$$;

revoke execute on function public.take_request_slot(text,text), public.reserve_intake() from public, anon, authenticated;
grant execute on function public.take_request_slot(text,text), public.reserve_intake() to service_role;
