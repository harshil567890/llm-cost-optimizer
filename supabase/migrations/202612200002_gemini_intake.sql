create function public.reserve_intake_for(p_provider text)
returns boolean language plpgsql set search_path = '' as $$
declare
  utc_now timestamp := clock_timestamp() at time zone 'UTC';
  budget_day date := utc_now::date;
  reserve_amount integer := case p_provider when 'openai' then 240000 when 'gemini' then 480000 end;
  reserved integer;
begin
  if reserve_amount is null or utc_now::time >= time '23:55:00' then return false; end if;

  insert into public.intake_budget as budget (day, reserved_microusd)
  values (budget_day, reserve_amount)
  on conflict (day) do update set reserved_microusd = budget.reserved_microusd + reserve_amount
  where budget.reserved_microusd <= 4800000 - reserve_amount
  returning reserved_microusd into reserved;

  return reserved is not null;
end;
$$;

create or replace function public.reserve_intake()
returns boolean language sql set search_path = '' as $$
  select public.reserve_intake_for('openai');
$$;

revoke execute on function public.reserve_intake_for(text) from public, anon, authenticated;
grant execute on function public.reserve_intake_for(text) to service_role;
