import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

type DailySectorRow = {
  data: string;
  setor: string;
  programado_volume: number | string | null;
  realizado_volume: number | string | null;
  programado_quantidade: number | string | null;
  realizado_quantidade: number | string | null;
  programado_unidade?: string | null;
  realizado_unidade?: string | null;
};

type SectorTotals = {
  total_programado: number;
  total_realizado: number;
  total_programado_pecas: number;
  total_realizado_pecas: number;
};

const SOURCE_SCHEMA = "chatbot";
const SOURCE_TABLE = "setores_diarios";

const readEnv = (...keys: string[]): string | null => {
  for (const key of keys) {
    const value = process.env[key];
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
};

const getAdminClient = (): ReturnType<typeof createClient> | null => {
  const url = readEnv("WAR_ROOM_SUPABASE_URL", "NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const key = readEnv(
    "WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
  if (!url || !key) return null;
  return createClient(url, key);
};

const toNumber = (value: number | string | null | undefined): number => {
  const parsed = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const addTotals = (target: SectorTotals, row: DailySectorRow): void => {
  target.total_programado += toNumber(row.programado_volume);
  target.total_realizado += toNumber(row.realizado_volume);
  target.total_programado_pecas += toNumber(row.programado_quantidade);
  target.total_realizado_pecas += toNumber(row.realizado_quantidade);
};

const createTotals = (): SectorTotals => ({
  total_programado: 0,
  total_realizado: 0,
  total_programado_pecas: 0,
  total_realizado_pecas: 0,
});

const dateOnly = (value: Date): string => value.toISOString().slice(0, 10);

const getWeekStart = (dateISO: string): string => {
  const date = new Date(`${dateISO}T00:00:00`);
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + mondayOffset);
  return dateOnly(date);
};

const getWeekEnd = (weekStartISO: string): string => {
  const date = new Date(`${weekStartISO}T00:00:00`);
  date.setDate(date.getDate() + 6);
  return dateOnly(date);
};

const fetchDailyRows = async (
  client: ReturnType<typeof createClient>,
  start: string,
  end: string,
): Promise<DailySectorRow[]> => {
  const queryClient = client as any;
  const { data, error } = await queryClient
    .schema(SOURCE_SCHEMA)
    .from(SOURCE_TABLE)
    .select(
      "data, setor, programado_volume, realizado_volume, programado_quantidade, realizado_quantidade, programado_unidade, realizado_unidade",
    )
    .gte("data", start)
    .lte("data", end)
    .order("data", { ascending: true })
    .order("setor", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DailySectorRow[];
};

const groupBySector = (rows: DailySectorRow[]): Array<SectorTotals & { setor: string }> => {
  const grouped = new Map<string, SectorTotals>();

  for (const row of rows) {
    const setor = String(row.setor ?? "").trim();
    if (!setor) continue;
    const current = grouped.get(setor) ?? createTotals();
    addTotals(current, row);
    grouped.set(setor, current);
  }

  return Array.from(grouped.entries()).map(([setor, totals]) => ({
    setor,
    ...totals,
  }));
};

const groupByWeek = (rows: DailySectorRow[]) => {
  const grouped = new Map<string, SectorTotals>();

  for (const row of rows) {
    if (!row.data) continue;
    const weekStart = getWeekStart(String(row.data));
    const current = grouped.get(weekStart) ?? createTotals();
    addTotals(current, row);
    grouped.set(weekStart, current);
  }

  return Array.from(grouped.entries())
    .map(([weekStart, totals]) => ({
      week_start: weekStart,
      week_end: getWeekEnd(weekStart),
      ...totals,
    }))
    .sort((a, b) => a.week_start.localeCompare(b.week_start));
};

const toDailyPayload = (rows: DailySectorRow[]) =>
  rows.map((row) => ({
    dia: row.data,
    data: row.data,
    setor: row.setor,
    total_programado: toNumber(row.programado_volume),
    total_realizado: toNumber(row.realizado_volume),
    total_programado_pecas: toNumber(row.programado_quantidade),
    total_realizado_pecas: toNumber(row.realizado_quantidade),
    programado_unidade: row.programado_unidade ?? "m3",
    realizado_unidade: row.realizado_unidade ?? "m3",
  }));

const sumTotals = (rows: Array<SectorTotals>): SectorTotals =>
  rows.reduce<SectorTotals>((acc, row) => {
    acc.total_programado += row.total_programado;
    acc.total_realizado += row.total_realizado;
    acc.total_programado_pecas += row.total_programado_pecas;
    acc.total_realizado_pecas += row.total_realizado_pecas;
    return acc;
  }, createTotals());

export async function GET(request: NextRequest) {
  const client = getAdminClient();
  if (!client) {
    return NextResponse.json(
      { ok: false, message: "Supabase nao configurado para rota de snapshot." },
      { status: 500 },
    );
  }

  // If service role key is not provided, return a friendly error instead of a 500
  if (!process.env.WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "A rota requer a Service Role Key do Supabase. Adicione WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY em .env.local e reinicie o servidor.",
        hint: "Esta rota necessita de permissões elevadas para ler do schema 'chatbot'.",
      },
      { status: 403 },
    );
  }

  const weekStart = request.nextUrl.searchParams.get("week_start");
  const weekEnd = request.nextUrl.searchParams.get("week_end");
  const monthStart = request.nextUrl.searchParams.get("month_start");
  const monthEnd = request.nextUrl.searchParams.get("month_end");

  try {
    let weekly: unknown[] = [];
    let monthly: unknown[] = [];

    if (weekStart && weekEnd) {
      const dailyRows = await fetchDailyRows(client, weekStart, weekEnd);
      const setores = groupBySector(dailyRows);
      const totals = sumTotals(setores);

      if (dailyRows.length > 0) {
        weekly = [
          {
            week_start: weekStart,
            week_end: weekEnd,
            ...totals,
            payload: setores.map((row) => ({
              inicio: weekStart,
              fim: weekEnd,
              ...row,
            })),
            source_table: `${SOURCE_SCHEMA}.${SOURCE_TABLE}`,
          },
        ];
      }
    }

    if (monthStart && monthEnd) {
      const dailyRows = await fetchDailyRows(client, monthStart, monthEnd);
      const setores = groupBySector(dailyRows);
      const semanas = groupByWeek(dailyRows);
      const totals = sumTotals(setores);

      if (dailyRows.length > 0) {
        monthly = [
          {
            month_start: monthStart,
            month_end: monthEnd,
            ...totals,
            payload: {
              setores,
              dias: toDailyPayload(dailyRows),
              semanas,
            },
            source_table: `${SOURCE_SCHEMA}.${SOURCE_TABLE}`,
          },
        ];
      }
    }

    return NextResponse.json({ ok: true, weekly, monthly });
  } catch (error) {
    let detail: string;
    try {
      detail = error instanceof Error ? error.message : JSON.stringify(error);
    } catch (e) {
      detail = String(error);
    }
    console.error("Error in /api/war-room-snapshot:", detail);
    return NextResponse.json(
      {
        ok: false,
        message: "Falha ao carregar snapshot do War Room.",
        error: detail,
      },
      { status: 500 },
    );
  }
}
