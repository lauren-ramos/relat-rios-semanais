import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const readEnv = (...keys: string[]): string | null => {
  for (const key of keys) {
    const value = process.env[key];
    if (value && value.trim().length > 0) return value.trim();
  }
  return null;
};

export async function GET(request: NextRequest) {
  const url = readEnv("WAR_ROOM_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const key = readEnv("WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY");
  const schema = readEnv("NEXT_PUBLIC_SUPABASE_SCHEMA") ?? "chatbot";
  const table = "setores_diarios";

  if (!url || !key) {
    return NextResponse.json(
      { ok: false, message: "Missing Supabase URL or Service Role Key in environment." },
      { status: 400 },
    );
  }

  const client = createClient(url, key);

  try {
    const query = client.schema(schema).from(table).select("id", { count: "exact" });
    const { data, error, count } = await query;
    if (error) {
      console.error("db-access select error:", error);
      return NextResponse.json({ ok: false, error: error.message ?? error }, { status: 500 });
    }

    // If count not provided, fallback to counting rows length
    const resultCount = typeof count === "number" ? count : (data ?? []).length;

    return NextResponse.json({ ok: true, schema, table, count: resultCount });
  } catch (e) {
    console.error("Error in /api/debug/db-access:", e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
