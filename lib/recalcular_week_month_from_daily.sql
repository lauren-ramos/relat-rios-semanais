-- Recalcula public.war_room_week_summary e public.war_room_month_summary
-- usando os dados de public.war_room_daily_snapshot.

begin;

-- 1) Recalculo semanal
with expanded as (
  select
    d.dia,
    date_trunc('week', d.dia)::date as week_start,
    (date_trunc('week', d.dia)::date + 6) as week_end,
    upper(trim(coalesce(i.item->>'setor', i.item->>'frente', 'SEM_SETOR'))) as setor,
    coalesce(nullif(i.item->>'programado', '')::numeric, nullif(i.item->>'total_programado', '')::numeric, 0) as programado,
    coalesce(nullif(i.item->>'realizado', '')::numeric, nullif(i.item->>'total_realizado', '')::numeric, 0) as realizado,
    coalesce(nullif(i.item->>'q_programado', '')::numeric, nullif(i.item->>'total_programado_pecas', '')::numeric, 0) as programado_pecas,
    coalesce(nullif(i.item->>'q_realizado', '')::numeric, nullif(i.item->>'total_realizado_pecas', '')::numeric, 0) as realizado_pecas
  from public.war_room_daily_snapshot d
  cross join lateral jsonb_array_elements(coalesce(d.payload, '[]'::jsonb)) as i(item)
),
weekly_setores as (
  select
    week_start,
    week_end,
    setor,
    sum(programado) as total_programado,
    sum(realizado) as total_realizado,
    sum(programado_pecas) as total_programado_pecas,
    sum(realizado_pecas) as total_realizado_pecas
  from expanded
  group by week_start, week_end, setor
),
weekly_payload as (
  select
    week_start,
    week_end,
    jsonb_agg(
      jsonb_build_object(
        'inicio', week_start,
        'fim', week_end,
        'setor', setor,
        'total_programado', total_programado,
        'total_realizado', total_realizado,
        'total_programado_pecas', total_programado_pecas,
        'total_realizado_pecas', total_realizado_pecas
      )
      order by setor
    ) as payload
  from weekly_setores
  group by week_start, week_end
),
weekly_totals as (
  select
    week_start,
    week_end,
    sum(total_programado) as total_programado,
    sum(total_realizado) as total_realizado,
    sum(total_programado_pecas) as total_programado_pecas,
    sum(total_realizado_pecas) as total_realizado_pecas
  from weekly_setores
  group by week_start, week_end
)
insert into public.war_room_week_summary (
  week_start,
  week_end,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas,
  payload,
  updated_at
)
select
  t.week_start,
  t.week_end,
  t.total_programado,
  t.total_realizado,
  t.total_programado_pecas,
  t.total_realizado_pecas,
  coalesce(p.payload, '[]'::jsonb) as payload,
  now()
from weekly_totals t
left join weekly_payload p
  on p.week_start = t.week_start
 and p.week_end = t.week_end
on conflict (week_start) do update
set
  week_end = excluded.week_end,
  total_programado = excluded.total_programado,
  total_realizado = excluded.total_realizado,
  total_programado_pecas = excluded.total_programado_pecas,
  total_realizado_pecas = excluded.total_realizado_pecas,
  payload = excluded.payload,
  updated_at = now();

-- Remove semanas sem origem no daily
delete from public.war_room_week_summary w
where not exists (
  select 1
  from public.war_room_daily_snapshot d
  where date_trunc('week', d.dia)::date = w.week_start
);

-- 2) Recalculo mensal
with expanded as (
  select
    d.dia,
    date_trunc('month', d.dia)::date as month_start,
    ((date_trunc('month', d.dia) + interval '1 month' - interval '1 day'))::date as month_end,
    upper(trim(coalesce(i.item->>'setor', i.item->>'frente', 'SEM_SETOR'))) as setor,
    coalesce(nullif(i.item->>'programado', '')::numeric, nullif(i.item->>'total_programado', '')::numeric, 0) as programado,
    coalesce(nullif(i.item->>'realizado', '')::numeric, nullif(i.item->>'total_realizado', '')::numeric, 0) as realizado,
    coalesce(nullif(i.item->>'q_programado', '')::numeric, nullif(i.item->>'total_programado_pecas', '')::numeric, 0) as programado_pecas,
    coalesce(nullif(i.item->>'q_realizado', '')::numeric, nullif(i.item->>'total_realizado_pecas', '')::numeric, 0) as realizado_pecas
  from public.war_room_daily_snapshot d
  cross join lateral jsonb_array_elements(coalesce(d.payload, '[]'::jsonb)) as i(item)
),
monthly_setores as (
  select
    month_start,
    month_end,
    setor,
    sum(programado) as total_programado,
    sum(realizado) as total_realizado,
    sum(programado_pecas) as total_programado_pecas,
    sum(realizado_pecas) as total_realizado_pecas
  from expanded
  group by month_start, month_end, setor
),
monthly_dias as (
  select
    month_start,
    month_end,
    dia,
    setor,
    sum(programado) as total_programado,
    sum(realizado) as total_realizado,
    sum(programado_pecas) as total_programado_pecas,
    sum(realizado_pecas) as total_realizado_pecas
  from expanded
  group by month_start, month_end, dia, setor
),
monthly_payload as (
  select
    ms.month_start,
    ms.month_end,
    jsonb_build_object(
      'setores',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'setor', s.setor,
            'total_programado', s.total_programado,
            'total_realizado', s.total_realizado,
            'total_programado_pecas', s.total_programado_pecas,
            'total_realizado_pecas', s.total_realizado_pecas
          )
          order by s.setor
        )
        from monthly_setores s
        where s.month_start = ms.month_start
          and s.month_end = ms.month_end
      ), '[]'::jsonb),
      'dias',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'dia', d.dia,
            'setor', d.setor,
            'total_programado', d.total_programado,
            'total_realizado', d.total_realizado,
            'total_programado_pecas', d.total_programado_pecas,
            'total_realizado_pecas', d.total_realizado_pecas
          )
          order by d.dia, d.setor
        )
        from monthly_dias d
        where d.month_start = ms.month_start
          and d.month_end = ms.month_end
      ), '[]'::jsonb)
    ) as payload
  from (select distinct month_start, month_end from monthly_setores) ms
),
monthly_totals as (
  select
    month_start,
    month_end,
    sum(total_programado) as total_programado,
    sum(total_realizado) as total_realizado,
    sum(total_programado_pecas) as total_programado_pecas,
    sum(total_realizado_pecas) as total_realizado_pecas
  from monthly_setores
  group by month_start, month_end
)
insert into public.war_room_month_summary (
  month_start,
  month_end,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas,
  payload,
  updated_at
)
select
  t.month_start,
  t.month_end,
  t.total_programado,
  t.total_realizado,
  t.total_programado_pecas,
  t.total_realizado_pecas,
  coalesce(p.payload, '{}'::jsonb) as payload,
  now()
from monthly_totals t
left join monthly_payload p
  on p.month_start = t.month_start
 and p.month_end = t.month_end
on conflict (month_start) do update
set
  month_end = excluded.month_end,
  total_programado = excluded.total_programado,
  total_realizado = excluded.total_realizado,
  total_programado_pecas = excluded.total_programado_pecas,
  total_realizado_pecas = excluded.total_realizado_pecas,
  payload = excluded.payload,
  updated_at = now();

-- Remove meses sem origem no daily
delete from public.war_room_month_summary m
where not exists (
  select 1
  from public.war_room_daily_snapshot d
  where date_trunc('month', d.dia)::date = m.month_start
);

-- Verificacao final
select
  week_start,
  week_end,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas
from public.war_room_week_summary
order by week_start desc
limit 8;

select
  month_start,
  month_end,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas
from public.war_room_month_summary
order by month_start desc
limit 6;

commit;

