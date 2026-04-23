create extension if not exists "pgcrypto";
create schema if not exists setores;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function setores.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Internal weekly metrics (manual or derived)
-- ---------------------------------------------------------------------------
create table if not exists setores.weekly_metrics (
  id uuid primary key default gen_random_uuid(),
  week_start date not null,
  week_end date not null,
  month_label text not null,
  setor text not null,
  frente text not null,
  programados numeric not null default 0,
  realizados numeric not null default 0,
  programados_pecas numeric not null default 0,
  realizados_pecas numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_metrics_unique unique (week_start, setor, frente)
);

alter table setores.weekly_metrics add column if not exists week_end date;
alter table setores.weekly_metrics add column if not exists month_label text;
alter table setores.weekly_metrics add column if not exists programados numeric not null default 0;
alter table setores.weekly_metrics add column if not exists realizados numeric not null default 0;
alter table setores.weekly_metrics add column if not exists programados_pecas numeric not null default 0;
alter table setores.weekly_metrics add column if not exists realizados_pecas numeric not null default 0;
alter table setores.weekly_metrics add column if not exists created_at timestamptz not null default now();
alter table setores.weekly_metrics add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_setores_weekly_metrics_week_start
  on setores.weekly_metrics using btree (week_start desc);

drop trigger if exists trg_setores_weekly_metrics_updated_at on setores.weekly_metrics;
create trigger trg_setores_weekly_metrics_updated_at
before update on setores.weekly_metrics
for each row
execute procedure setores.set_updated_at();

-- ---------------------------------------------------------------------------
-- Daily snapshots (used by the app as fallback source)
-- ---------------------------------------------------------------------------
create table if not exists setores.war_room_daily_snapshot (
  dia date not null,
  total_programado numeric not null default 0,
  total_realizado numeric not null default 0,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_daily_snapshot_pkey primary key (dia)
);

create table if not exists setores.war_room_programacao_snapshot (
  dia date not null,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_programacao_snapshot_pkey primary key (dia)
);

drop trigger if exists trg_setores_daily_snapshot_updated_at on setores.war_room_daily_snapshot;
create trigger trg_setores_daily_snapshot_updated_at
before update on setores.war_room_daily_snapshot
for each row
execute procedure setores.set_updated_at();

drop trigger if exists trg_setores_programacao_snapshot_updated_at on setores.war_room_programacao_snapshot;
create trigger trg_setores_programacao_snapshot_updated_at
before update on setores.war_room_programacao_snapshot
for each row
execute procedure setores.set_updated_at();

-- ---------------------------------------------------------------------------
-- Aggregated weekly snapshot by sector
-- ---------------------------------------------------------------------------
create table if not exists setores.war_room_programacao_week_snapshot (
  semana_inicio date not null,
  semana_fim date not null,
  setor text not null,
  total_programado numeric not null default 0,
  total_realizado numeric not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint war_room_programacao_week_snapshot_unique unique (semana_inicio, setor)
);

drop trigger if exists trg_setores_programacao_week_snapshot_updated_at on setores.war_room_programacao_week_snapshot;
create trigger trg_setores_programacao_week_snapshot_updated_at
before update on setores.war_room_programacao_week_snapshot
for each row
execute procedure setores.set_updated_at();

create or replace function setores.refresh_war_room_week_snapshot(
  p_week_start date,
  p_week_end date,
  p_month_label text
)
returns void
language plpgsql
security definer
as $$
begin
  delete from setores.war_room_programacao_week_snapshot
  where semana_inicio = p_week_start;

  with fonte as (
    select
      lower(trim(wm.setor)) as setor,
      trim(wm.frente) as frente,
      sum(coalesce(wm.programados, 0))::numeric as programado,
      sum(coalesce(wm.realizados, 0))::numeric as realizado,
      sum(coalesce(wm.programados_pecas, 0))::numeric as programado_pecas,
      sum(coalesce(wm.realizados_pecas, 0))::numeric as realizado_pecas
    from setores.weekly_metrics wm
    where wm.week_start = p_week_start
    group by lower(trim(wm.setor)), trim(wm.frente)
  )
  insert into setores.war_room_programacao_week_snapshot (
    semana_inicio,
    semana_fim,
    setor,
    total_programado,
    total_realizado,
    payload
  )
  select
    p_week_start,
    p_week_end,
    f.setor,
    sum(f.programado),
    sum(f.realizado),
    jsonb_build_object(
      'month_label', p_month_label,
      'source_table', 'setores.weekly_metrics',
      'frentes', jsonb_agg(
        jsonb_build_object(
          'frente', f.frente,
          'programado', f.programado,
          'realizado', f.realizado,
          'programado_pecas', f.programado_pecas,
          'realizado_pecas', f.realizado_pecas
        ) order by f.frente
      )
    )
  from fonte f
  group by f.setor;
end;
$$;

-- ---------------------------------------------------------------------------
-- Sync from public API raw tables
-- ---------------------------------------------------------------------------
create or replace function setores.sync_from_public()
returns void
language plpgsql
security definer
as $$
begin
  if to_regclass('public.war_room_daily_snapshot') is not null then
    insert into setores.war_room_daily_snapshot (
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
    insert into setores.war_room_programacao_snapshot (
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
-- Security / permissions
-- ---------------------------------------------------------------------------
alter table setores.weekly_metrics enable row level security;
alter table setores.war_room_daily_snapshot enable row level security;
alter table setores.war_room_programacao_snapshot enable row level security;
alter table setores.war_room_programacao_week_snapshot enable row level security;

grant usage on schema setores to anon, authenticated;
grant select, insert, update, delete on setores.weekly_metrics to anon, authenticated;
grant select, insert, update, delete on setores.war_room_daily_snapshot to anon, authenticated;
grant select, insert, update, delete on setores.war_room_programacao_snapshot to anon, authenticated;
grant select, insert, update, delete on setores.war_room_programacao_week_snapshot to anon, authenticated;
grant execute on function setores.refresh_war_room_week_snapshot(date, date, text) to anon, authenticated;
grant execute on function setores.sync_from_public() to anon, authenticated;

drop policy if exists "Allow read weekly metrics" on setores.weekly_metrics;
create policy "Allow read weekly metrics"
on setores.weekly_metrics
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert weekly metrics" on setores.weekly_metrics;
create policy "Allow upsert weekly metrics"
on setores.weekly_metrics
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update weekly metrics" on setores.weekly_metrics;
create policy "Allow update weekly metrics"
on setores.weekly_metrics
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete weekly metrics" on setores.weekly_metrics;
create policy "Allow delete weekly metrics"
on setores.weekly_metrics
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read daily snapshot" on setores.war_room_daily_snapshot;
create policy "Allow read daily snapshot"
on setores.war_room_daily_snapshot
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert daily snapshot" on setores.war_room_daily_snapshot;
create policy "Allow upsert daily snapshot"
on setores.war_room_daily_snapshot
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update daily snapshot" on setores.war_room_daily_snapshot;
create policy "Allow update daily snapshot"
on setores.war_room_daily_snapshot
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete daily snapshot" on setores.war_room_daily_snapshot;
create policy "Allow delete daily snapshot"
on setores.war_room_daily_snapshot
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read programacao snapshot" on setores.war_room_programacao_snapshot;
create policy "Allow read programacao snapshot"
on setores.war_room_programacao_snapshot
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert programacao snapshot" on setores.war_room_programacao_snapshot;
create policy "Allow upsert programacao snapshot"
on setores.war_room_programacao_snapshot
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update programacao snapshot" on setores.war_room_programacao_snapshot;
create policy "Allow update programacao snapshot"
on setores.war_room_programacao_snapshot
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete programacao snapshot" on setores.war_room_programacao_snapshot;
create policy "Allow delete programacao snapshot"
on setores.war_room_programacao_snapshot
for delete
to anon, authenticated
using (true);

drop policy if exists "Allow read weekly snapshot" on setores.war_room_programacao_week_snapshot;
create policy "Allow read weekly snapshot"
on setores.war_room_programacao_week_snapshot
for select
to anon, authenticated
using (true);

drop policy if exists "Allow upsert weekly snapshot" on setores.war_room_programacao_week_snapshot;
create policy "Allow upsert weekly snapshot"
on setores.war_room_programacao_week_snapshot
for insert
to anon, authenticated
with check (true);

drop policy if exists "Allow update weekly snapshot" on setores.war_room_programacao_week_snapshot;
create policy "Allow update weekly snapshot"
on setores.war_room_programacao_week_snapshot
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow delete weekly snapshot" on setores.war_room_programacao_week_snapshot;
create policy "Allow delete weekly snapshot"
on setores.war_room_programacao_week_snapshot
for delete
to anon, authenticated
using (true);

-- Optional: allow read from public raw API tables for diagnostics/fallback
grant usage on schema public to anon, authenticated;

do $$
begin
  if to_regclass('public.war_room_daily_snapshot') is not null then
    execute 'grant select on table public.war_room_daily_snapshot to anon, authenticated';
    execute 'drop policy if exists "Allow read public daily snapshot" on public.war_room_daily_snapshot';
    execute 'create policy "Allow read public daily snapshot" on public.war_room_daily_snapshot for select to anon, authenticated using (true)';
  end if;
  if to_regclass('public.war_room_programacao_snapshot') is not null then
    execute 'grant select on table public.war_room_programacao_snapshot to anon, authenticated';
    execute 'drop policy if exists "Allow read public programacao snapshot" on public.war_room_programacao_snapshot';
    execute 'create policy "Allow read public programacao snapshot" on public.war_room_programacao_snapshot for select to anon, authenticated using (true)';
  end if;
end;
$$;

select setores.sync_from_public();
