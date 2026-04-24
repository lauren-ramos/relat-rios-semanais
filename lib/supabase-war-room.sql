create extension if not exists "pgcrypto";
create schema if not exists war_room;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function war_room.set_updated_at()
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
create table if not exists war_room.war_room_week_summary (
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

create index if not exists idx_war_room_war_room_week_summary_week_end
  on war_room.war_room_week_summary using btree (week_end desc);

drop trigger if exists trg_war_room_week_summary_updated_at on war_room.war_room_week_summary;
create trigger trg_war_room_week_summary_updated_at
before update on war_room.war_room_week_summary
for each row
execute procedure war_room.set_updated_at();

-- ---------------------------------------------------------------------------
-- Monthly summary
-- ---------------------------------------------------------------------------
create table if not exists war_room.war_room_month_summary (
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

create index if not exists idx_war_room_war_room_month_summary_month_end
  on war_room.war_room_month_summary using btree (month_end desc);

drop trigger if exists trg_war_room_month_summary_updated_at on war_room.war_room_month_summary;
create trigger trg_war_room_month_summary_updated_at
before update on war_room.war_room_month_summary
for each row
execute procedure war_room.set_updated_at();

-- ---------------------------------------------------------------------------
-- Daily snapshots (fallback/source for weekly aggregation)
-- ---------------------------------------------------------------------------
create table if not exists war_room.war_room_daily_snapshot (
  dia date not null,
  total_programado numeric not null default 0,
  total_realizado numeric not null default 0,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_daily_snapshot_pkey primary key (dia)
);

drop trigger if exists trg_war_room_daily_snapshot_updated_at on war_room.war_room_daily_snapshot;
create trigger trg_war_room_daily_snapshot_updated_at
before update on war_room.war_room_daily_snapshot
for each row
execute procedure war_room.set_updated_at();

create table if not exists war_room.war_room_programacao_snapshot (
  dia date not null,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_programacao_snapshot_pkey primary key (dia)
);

drop trigger if exists trg_war_room_programacao_snapshot_updated_at on war_room.war_room_programacao_snapshot;
create trigger trg_war_room_programacao_snapshot_updated_at
before update on war_room.war_room_programacao_snapshot
for each row
execute procedure war_room.set_updated_at();

-- ---------------------------------------------------------------------------
-- Sync from public schema
-- ---------------------------------------------------------------------------
create or replace function war_room.sync_from_public()
returns void
language plpgsql
security definer
as $$
begin
  if to_regclass('public.war_room_week_summary') is not null then
    insert into war_room.war_room_week_summary (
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
    insert into war_room.war_room_month_summary (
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

  if to_regclass('public.war_room_daily_snapshot') is not null then
    insert into war_room.war_room_daily_snapshot (
      dia,
      total_programado,
      total_realizado,
      payload
    )
    select
      dia,
      coalesce(total_programado, 0),
      coalesce(total_realizado, 0),
      coalesce(payload, '[]'::jsonb)
    from public.war_room_daily_snapshot
    on conflict (dia) do update
    set
      total_programado = excluded.total_programado,
      total_realizado = excluded.total_realizado,
      payload = excluded.payload,
      updated_at = now();
  end if;

  if to_regclass('public.war_room_programacao_snapshot') is not null then
    insert into war_room.war_room_programacao_snapshot (
      dia,
      payload
    )
    select
      dia,
      coalesce(payload, '[]'::jsonb)
    from public.war_room_programacao_snapshot
    on conflict (dia) do update
    set
      payload = excluded.payload,
      updated_at = now();
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS and permissions
-- ---------------------------------------------------------------------------
alter table war_room.war_room_week_summary enable row level security;
alter table war_room.war_room_month_summary enable row level security;
alter table war_room.war_room_daily_snapshot enable row level security;
alter table war_room.war_room_programacao_snapshot enable row level security;

grant usage on schema war_room to anon, authenticated;
grant select, insert, update, delete on war_room.war_room_week_summary to anon, authenticated;
grant select, insert, update, delete on war_room.war_room_month_summary to anon, authenticated;
grant select, insert, update, delete on war_room.war_room_daily_snapshot to anon, authenticated;
grant select, insert, update, delete on war_room.war_room_programacao_snapshot to anon, authenticated;
grant execute on function war_room.sync_from_public() to anon, authenticated;

drop policy if exists "Allow read week summary" on war_room.war_room_week_summary;
create policy "Allow read week summary"
on war_room.war_room_week_summary
for select
to anon, authenticated
using (true);

drop policy if exists "Allow insert week summary" on war_room.war_room_week_summary;
create policy "Allow insert week summary"
on war_room.war_room_week_summary
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update week summary" on war_room.war_room_week_summary;
create policy "Allow update week summary"
on war_room.war_room_week_summary
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete week summary" on war_room.war_room_week_summary;
create policy "Allow delete week summary"
on war_room.war_room_week_summary
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read month summary" on war_room.war_room_month_summary;
create policy "Allow read month summary"
on war_room.war_room_month_summary
for select
to anon, authenticated
using (true);

drop policy if exists "Allow insert month summary" on war_room.war_room_month_summary;
create policy "Allow insert month summary"
on war_room.war_room_month_summary
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update month summary" on war_room.war_room_month_summary;
create policy "Allow update month summary"
on war_room.war_room_month_summary
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete month summary" on war_room.war_room_month_summary;
create policy "Allow delete month summary"
on war_room.war_room_month_summary
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read daily snapshot" on war_room.war_room_daily_snapshot;
create policy "Allow read daily snapshot"
on war_room.war_room_daily_snapshot
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert daily snapshot" on war_room.war_room_daily_snapshot;
create policy "Allow upsert daily snapshot"
on war_room.war_room_daily_snapshot
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update daily snapshot" on war_room.war_room_daily_snapshot;
create policy "Allow update daily snapshot"
on war_room.war_room_daily_snapshot
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete daily snapshot" on war_room.war_room_daily_snapshot;
create policy "Allow delete daily snapshot"
on war_room.war_room_daily_snapshot
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read programacao snapshot" on war_room.war_room_programacao_snapshot;
create policy "Allow read programacao snapshot"
on war_room.war_room_programacao_snapshot
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert programacao snapshot" on war_room.war_room_programacao_snapshot;
create policy "Allow upsert programacao snapshot"
on war_room.war_room_programacao_snapshot
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update programacao snapshot" on war_room.war_room_programacao_snapshot;
create policy "Allow update programacao snapshot"
on war_room.war_room_programacao_snapshot
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete programacao snapshot" on war_room.war_room_programacao_snapshot;
create policy "Allow delete programacao snapshot"
on war_room.war_room_programacao_snapshot
for delete
to anon, authenticated
using (true);

select war_room.sync_from_public();
