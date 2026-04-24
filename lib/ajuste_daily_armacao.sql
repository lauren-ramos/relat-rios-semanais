-- Ajustes solicitados no daily (public.war_room_daily_snapshot)
-- 1) Armacao programado
--    dia 16 -> 2972.42 | 20 pÃ§
--    dia 19 -> 3284.02 | 32 pÃ§
-- 2) Dia 22 com payload completo informado (inclui Armacao realizado 1825.69 | 8 pÃ§)

-- Helper para recalcular totais com base no payload
create or replace function public._recalc_daily_totals(p_payload jsonb)
returns table (
  total_programado numeric,
  total_realizado numeric,
  total_programado_pecas numeric,
  total_realizado_pecas numeric
)
language sql
as $$
  select
    coalesce(sum(coalesce(nullif(elem->>'programado','')::numeric, nullif(elem->>'total_programado','')::numeric, 0)), 0) as total_programado,
    coalesce(sum(coalesce(nullif(elem->>'realizado','')::numeric, nullif(elem->>'total_realizado','')::numeric, 0)), 0) as total_realizado,
    coalesce(sum(coalesce(nullif(elem->>'q_programado','')::numeric, nullif(elem->>'total_programado_pecas','')::numeric, 0)), 0) as total_programado_pecas,
    coalesce(sum(coalesce(nullif(elem->>'q_realizado','')::numeric, nullif(elem->>'total_realizado_pecas','')::numeric, 0)), 0) as total_realizado_pecas
  from jsonb_array_elements(p_payload) as elem;
$$;

-- Dia 16: atualiza Armacao (programacao)
with patched as (
  select
    dia,
    (
      select jsonb_agg(
        case
          when upper(elem->>'setor') like 'ARMA%'
            then elem
              || jsonb_build_object('programado', 2972.42, 'q_programado', 20)
          else elem
        end
        order by ord
      )
      from jsonb_array_elements(payload) with ordinality as t(elem, ord)
    ) as payload
  from public.war_room_daily_snapshot
  where dia = date '2026-04-16'
)
update public.war_room_daily_snapshot d
set
  payload = p.payload,
  total_programado = r.total_programado,
  total_realizado = r.total_realizado,
  total_programado_pecas = r.total_programado_pecas,
  total_realizado_pecas = r.total_realizado_pecas,
  updated_at = now()
from patched p,
     lateral public._recalc_daily_totals(p.payload) r
where d.dia = p.dia;

-- Dia 19: upsert com Armacao (programacao)
insert into public.war_room_daily_snapshot (
  dia,
  payload,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas,
  created_at,
  updated_at
)
values (
  date '2026-04-19',
  jsonb_build_array(
    jsonb_build_object(
      'setor', 'ARMACAO',
      'unidade', 'kg_pc',
      'programado', 3284.02,
      'q_programado', 32,
      'realizado', 0,
      'q_realizado', 0
    )
  ),
  3284.02,
  0,
  32,
  0,
  now(),
  now()
)
on conflict (dia) do update
set
  payload = (
    select jsonb_agg(
      case
        when upper(elem->>'setor') like 'ARMA%'
          then elem || jsonb_build_object('programado', 3284.02, 'q_programado', 32)
        else elem
      end
      order by ord
    )
    from jsonb_array_elements(public.war_room_daily_snapshot.payload) with ordinality as t(elem, ord)
  ),
  updated_at = now();

-- Recalcula totais do dia 19 apos upsert
with payload_19 as (
  select dia, payload
  from public.war_room_daily_snapshot
  where dia = date '2026-04-19'
),
totals_19 as (
  select p.dia, r.*
  from payload_19 p
  cross join lateral public._recalc_daily_totals(p.payload) r
)
update public.war_room_daily_snapshot d
set
  total_programado = t.total_programado,
  total_realizado = t.total_realizado,
  total_programado_pecas = t.total_programado_pecas,
  total_realizado_pecas = t.total_realizado_pecas,
  updated_at = now()
from totals_19 t
where d.dia = t.dia;

-- Dia 22: aplica payload completo informado
with input_payload as (
  select
    date '2026-04-22' as dia,
    '[
      {
        "fim": "2026-04-22",
        "setor": "ESCOAMENTO",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 0,
        "total_programado": 125.20000000000002,
        "total_realizado_pecas": 0,
        "total_programado_pecas": 67
      },
      {
        "fim": "2026-04-22",
        "setor": "ARMACAO",
        "inicio": "2026-04-16",
        "unidade": "kg_pc",
        "total_realizado": 1825.69,
        "total_programado": 2025.51,
        "total_realizado_pecas": 8,
        "total_programado_pecas": 21
      },
      {
        "fim": "2026-04-22",
        "setor": "CONCRETAGEM FORMAS",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 0,
        "total_programado": 90.774,
        "total_realizado_pecas": 0,
        "total_programado_pecas": 55
      },
      {
        "fim": "2026-04-22",
        "setor": "CONCRETAGEM PISTA",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 0,
        "total_programado": 28.03,
        "total_realizado_pecas": 0,
        "total_programado_pecas": 13
      },
      {
        "fim": "2026-04-22",
        "setor": "CONCRETAGEM PAINEL",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 0,
        "total_programado": 38.620000000000005,
        "total_realizado_pecas": 0,
        "total_programado_pecas": 71
      },
      {
        "fim": "2026-04-22",
        "setor": "ACABAMENTO",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 5.95,
        "total_programado": 185.65600000000003,
        "total_realizado_pecas": 5,
        "total_programado_pecas": 100
      },
      {
        "fim": "2026-04-22",
        "setor": "EXPEDICAO",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 35.38699999999999,
        "total_programado": 146.62000000000003,
        "total_realizado_pecas": 33,
        "total_programado_pecas": 108
      },
      {
        "fim": "2026-04-22",
        "setor": "MONTAGEM",
        "inicio": "2026-04-16",
        "unidade": "vol_pc",
        "total_realizado": 11.898,
        "total_programado": 0,
        "total_realizado_pecas": 16,
        "total_programado_pecas": 0
      }
    ]'::jsonb as payload
),
calculated as (
  select i.dia, i.payload, r.*
  from input_payload i
  cross join lateral public._recalc_daily_totals(i.payload) r
)
insert into public.war_room_daily_snapshot (
  dia,
  payload,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas,
  created_at,
  updated_at
)
select
  dia,
  payload,
  total_programado,
  total_realizado,
  total_programado_pecas,
  total_realizado_pecas,
  now(),
  now()
from calculated
on conflict (dia) do update
set
  payload = excluded.payload,
  total_programado = excluded.total_programado,
  total_realizado = excluded.total_realizado,
  total_programado_pecas = excluded.total_programado_pecas,
  total_realizado_pecas = excluded.total_realizado_pecas,
  updated_at = now();

-- VerificaÃ§Ã£o final
select dia, total_programado, total_realizado, total_programado_pecas, total_realizado_pecas
from public.war_room_daily_snapshot
where dia in (date '2026-04-16', date '2026-04-19', date '2026-04-22')
order by dia;

