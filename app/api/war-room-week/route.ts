import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

type DailySectorRow = {
  data: string;
  setor: string;
  programado_volume: number | string | null;
  realizado_volume: number | string | null;
  programado_quantidade: number | string | null;
  realizado_quantidade: number | string | null;
};

type WeekSectorTotal = {
  inicio: string;
  fim: string;
  setor: string;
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

const getClient = (): ReturnType<typeof createClient> | null => {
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

const fetchDailyRows = async (
  client: ReturnType<typeof createClient>,
  start: string,
  end: string,
): Promise<DailySectorRow[]> => {
  const queryClient = client as any;
  const { data, error } = await queryClient
    .schema(SOURCE_SCHEMA)
    .from(SOURCE_TABLE)
    .select("data, setor, programado_volume, realizado_volume, programado_quantidade, realizado_quantidade")
    .gte("data", start)
    .lte("data", end)
    .order("setor", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DailySectorRow[];
};

const aggregateWeek = (rows: DailySectorRow[], weekStart: string, weekEnd: string): WeekSectorTotal[] => {
  const grouped = new Map<string, WeekSectorTotal>();

  for (const row of rows) {
    const setor = String(row.setor ?? "").trim();
    if (!setor) continue;

    const current = grouped.get(setor) ?? {
      inicio: weekStart,
      fim: weekEnd,
      setor,
      total_programado: 0,
      total_realizado: 0,
      total_programado_pecas: 0,
      total_realizado_pecas: 0,
    };

    current.total_programado += toNumber(row.programado_volume);
    current.total_realizado += toNumber(row.realizado_volume);
    current.total_programado_pecas += toNumber(row.programado_quantidade);
    current.total_realizado_pecas += toNumber(row.realizado_quantidade);
    grouped.set(setor, current);
  }

  return Array.from(grouped.values());
};

export async function GET(request: NextRequest) {
  const client = getClient();
  if (!client) {
    return NextResponse.json(
      {
        ok: false,
        message: "Supabase nao configurado para rota semanal.",
      },
      { status: 500 },
    );
  }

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

  const weekStart = request.nextUrl.searchParams.get("week_start") ?? request.nextUrl.searchParams.get("start");
  const weekEnd = request.nextUrl.searchParams.get("week_end") ?? request.nextUrl.searchParams.get("end");

  if (!weekStart || !weekEnd) {
    return NextResponse.json(
      {
        ok: false,
        message: "Informe week_start e week_end.",
      },
      { status: 400 },
    );
  }

  try {
    const rows = await fetchDailyRows(client, weekStart, weekEnd);

    return NextResponse.json({
      ok: true,
      data: aggregateWeek(rows, weekStart, weekEnd),
      source_table: `${SOURCE_SCHEMA}.${SOURCE_TABLE}`,
    });
  } catch (error) {
    let detail: string;
    try {
      detail = error instanceof Error ? error.message : JSON.stringify(error);
    } catch (e) {
      detail = String(error);
    }
    console.error("Error in /api/war-room-week:", detail);
    return NextResponse.json(
      {
        ok: false,
        message: "Falha ao carregar dados semanais do War Room.",
        error: detail,
      },
      { status: 500 },
    );
  }
}
