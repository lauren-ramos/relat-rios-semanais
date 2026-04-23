create extension if not exists "pgcrypto";
create schema if not exists relatorios;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function relatorios.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Weekly summary
-- ---------------------------------------------------------------------------
create table if not exists relatorios.war_room_week_summary (
  week_start date not null,
  week_end date not null,
  total_programado numeric not null default 0,
  total_realizado numeric not null default 0,
  total_programado_pecas numeric not null default 0,
  total_realizado_pecas numeric not null default 0,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_week_summary_pkey primary key (week_start)
);

alter table relatorios.war_room_week_summary add column if not exists week_end date;
alter table relatorios.war_room_week_summary add column if not exists total_programado numeric not null default 0;
alter table relatorios.war_room_week_summary add column if not exists total_realizado numeric not null default 0;
alter table relatorios.war_room_week_summary add column if not exists total_programado_pecas numeric not null default 0;
alter table relatorios.war_room_week_summary add column if not exists total_realizado_pecas numeric not null default 0;
alter table relatorios.war_room_week_summary add column if not exists payload jsonb not null default '[]'::jsonb;
alter table relatorios.war_room_week_summary add column if not exists created_at timestamptz not null default now();
alter table relatorios.war_room_week_summary add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_relatorios_week_summary_week_end
  on relatorios.war_room_week_summary using btree (week_end desc);

drop trigger if exists trg_relatorios_week_summary_updated_at on relatorios.war_room_week_summary;
create trigger trg_relatorios_week_summary_updated_at
before update on relatorios.war_room_week_summary
for each row
execute procedure relatorios.set_updated_at();

-- ---------------------------------------------------------------------------
-- Monthly summary
-- ---------------------------------------------------------------------------
create table if not exists relatorios.war_room_month_summary (
  month_start date not null,
  month_end date not null,
  total_programado numeric not null default 0,
  total_realizado numeric not null default 0,
  total_programado_pecas numeric not null default 0,
  total_realizado_pecas numeric not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_month_summary_pkey primary key (month_start)
);

alter table relatorios.war_room_month_summary add column if not exists month_end date;
alter table relatorios.war_room_month_summary add column if not exists total_programado numeric not null default 0;
alter table relatorios.war_room_month_summary add column if not exists total_realizado numeric not null default 0;
alter table relatorios.war_room_month_summary add column if not exists total_programado_pecas numeric not null default 0;
alter table relatorios.war_room_month_summary add column if not exists total_realizado_pecas numeric not null default 0;
alter table relatorios.war_room_month_summary add column if not exists payload jsonb not null default '{}'::jsonb;
alter table relatorios.war_room_month_summary add column if not exists created_at timestamptz not null default now();
alter table relatorios.war_room_month_summary add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_relatorios_month_summary_month_end
  on relatorios.war_room_month_summary using btree (month_end desc);

drop trigger if exists trg_relatorios_month_summary_updated_at on relatorios.war_room_month_summary;
create trigger trg_relatorios_month_summary_updated_at
before update on relatorios.war_room_month_summary
for each row
execute procedure relatorios.set_updated_at();

-- ---------------------------------------------------------------------------
-- Sync from public (API raw tables)
-- ---------------------------------------------------------------------------
create or replace function relatorios.sync_from_public()
returns void
language plpgsql
security definer
as $$
begin
  if to_regclass('public.war_room_week_summary') is not null then
    insert into relatorios.war_room_week_summary (
      week_start,
      week_end,
      total_programado,
      total_realizado,
      total_programado_pecas,
      total_realizado_pecas,
      payload
    )
    select
      week_start,
      week_end,
      coalesce(total_programado, 0),
      coalesce(total_realizado, 0),
      coalesce(total_programado_pecas, 0),
      coalesce(total_realizado_pecas, 0),
      coalesce(payload, '[]'::jsonb)
    from public.war_room_week_summary
    on conflict (week_start) do update
    set
      week_end = excluded.week_end,
      total_programado = excluded.total_programado,
      total_realizado = excluded.total_realizado,
      total_programado_pecas = excluded.total_programado_pecas,
      total_realizado_pecas = excluded.total_realizado_pecas,
      payload = excluded.payload,
      updated_at = now();
  end if;

  if to_regclass('public.war_room_month_summary') is not null then
    insert into relatorios.war_room_month_summary (
      month_start,
      month_end,
      total_programado,
      total_realizado,
      total_programado_pecas,
      total_realizado_pecas,
      payload
    )
    select
      month_start,
      month_end,
      coalesce(total_programado, 0),
      coalesce(total_realizado, 0),
      coalesce(total_programado_pecas, 0),
      coalesce(total_realizado_pecas, 0),
      coalesce(payload, '{}'::jsonb)
    from public.war_room_month_summary
    on conflict (month_start) do update
    set
      month_end = excluded.month_end,
      total_programado = excluded.total_programado,
      total_realizado = excluded.total_realizado,
      total_programado_pecas = excluded.total_programado_pecas,
      total_realizado_pecas = excluded.total_realizado_pecas,
      payload = excluded.payload,
      updated_at = now();
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Security / permissions
-- ---------------------------------------------------------------------------
alter table relatorios.war_room_week_summary enable row level security;
alter table relatorios.war_room_month_summary enable row level security;

grant usage on schema relatorios to anon, authenticated;
grant select, insert, update, delete on relatorios.war_room_week_summary to anon, authenticated;
grant select, insert, update, delete on relatorios.war_room_month_summary to anon, authenticated;
grant execute on function relatorios.sync_from_public() to anon, authenticated;

drop policy if exists "Allow read week summary" on relatorios.war_room_week_summary;
create policy "Allow read week summary"
on relatorios.war_room_week_summary
for select
to anon, authenticated
using (true);

drop policy if exists "Allow insert week summary" on relatorios.war_room_week_summary;
create policy "Allow insert week summary"
on relatorios.war_room_week_summary
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update week summary" on relatorios.war_room_week_summary;
create policy "Allow update week summary"
on relatorios.war_room_week_summary
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete week summary" on relatorios.war_room_week_summary;
create policy "Allow delete week summary"
on relatorios.war_room_week_summary
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read month summary" on relatorios.war_room_month_summary;
create policy "Allow read month summary"
on relatorios.war_room_month_summary
for select
to anon, authenticated
using (true);

drop policy if exists "Allow insert month summary" on relatorios.war_room_month_summary;
create policy "Allow insert month summary"
on relatorios.war_room_month_summary
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update month summary" on relatorios.war_room_month_summary;
create policy "Allow update month summary"
on relatorios.war_room_month_summary
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete month summary" on relatorios.war_room_month_summary;
create policy "Allow delete month summary"
on relatorios.war_room_month_summary
for delete
to anon, authenticated
using (true);

-- Optional: allow read of public API raw tables as fallback
grant usage on schema public to anon, authenticated;

do $$
begin
  if to_regclass('public.war_room_week_summary') is not null then
    execute 'grant select on table public.war_room_week_summary to anon, authenticated';
    execute 'drop policy if exists "Allow read public week summary" on public.war_room_week_summary';
    execute 'create policy "Allow read public week summary" on public.war_room_week_summary for select to anon, authenticated using (true)';
  end if;
  if to_regclass('public.war_room_month_summary') is not null then
    execute 'grant select on table public.war_room_month_summary to anon, authenticated';
    execute 'drop policy if exists "Allow read public month summary" on public.war_room_month_summary';
    execute 'create policy "Allow read public month summary" on public.war_room_month_summary for select to anon, authenticated using (true)';
  end if;
end;
$$;

select relatorios.sync_from_public();
