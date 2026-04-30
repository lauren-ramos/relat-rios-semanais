import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const readEnv = (...keys: string[]): string | null => {
  for (const key of keys) {
    const value = process.env[key];
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
};

const getAdminClient = (): any => {
  const url = readEnv("WAR_ROOM_SUPABASE_URL", "NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const key = readEnv("WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !key) return null;
  return createClient(url, key);
};

const getSchemaCandidates = (): string[] => {
  const configured =
    readEnv("WAR_ROOM_DB_SCHEMA", "NEXT_PUBLIC_WAR_ROOM_DB_SCHEMA", "NEXT_PUBLIC_SUPABASE_SCHEMA") ?? "public";
  return Array.from(new Set([configured, "public"].map((value) => value.trim()).filter(Boolean)));
};

const tableRef = (client: any, schemaName: string, tableName: string) => {
  const typedClient = client;
  return schemaName === "public"
    ? typedClient.from(tableName)
    : typedClient.schema(schemaName).from(tableName);
};

export async function GET(request: NextRequest) {
  const client = getAdminClient();
  if (!client) {
    return NextResponse.json(
      { ok: false, message: "Supabase nao configurado para rota de snapshot." },
      { status: 500 },
    );
  }

  const weekStart = request.nextUrl.searchParams.get("week_start");
  const weekEnd = request.nextUrl.searchParams.get("week_end");
  const monthStart = request.nextUrl.searchParams.get("month_start");
  const monthEnd = request.nextUrl.searchParams.get("month_end");

  try {
    let weekly: unknown[] = [];
    let monthly: unknown[] = [];
    const schemaCandidates = getSchemaCandidates();

    if (weekStart && weekEnd) {
      for (const schemaName of schemaCandidates) {
        const { data, error } = await tableRef(client, schemaName, "war_room_week_summary")
          .select(
            "week_start, week_end, total_programado, total_realizado, total_programado_pecas, total_realizado_pecas, payload",
          )
          .lte("week_start", weekEnd)
          .gte("week_end", weekStart)
          .order("week_start", { ascending: false });
        if (!error && data && data.length > 0) {
          weekly = data;
          break;
        }
      }
    }

    if (monthStart && monthEnd) {
      for (const schemaName of schemaCandidates) {
        const { data, error } = await tableRef(client, schemaName, "war_room_month_summary")
          .select("*")
          .lte("month_start", monthEnd)
          .gte("month_end", monthStart)
          .order("month_start", { ascending: true });
        if (!error && data && data.length > 0) {
          monthly = data;
          break;
        }
      }
    }

    return NextResponse.json({ ok: true, weekly, monthly });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Falha ao carregar snapshot do War Room.",
        error: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}
