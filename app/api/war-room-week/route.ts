import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const getBaseUrl = (): string | null =>
  process.env.WAR_ROOM_API_BASE_URL ?? process.env.NEXT_PUBLIC_WAR_ROOM_API_BASE_URL ?? null;

const getWeekPath = (): string =>
  process.env.WAR_ROOM_API_WEEK_PATH ?? process.env.NEXT_PUBLIC_WAR_ROOM_API_WEEK_PATH ?? "/api/war-room-week";

export async function GET(request: NextRequest) {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      {
        ok: false,
        message: "WAR_ROOM_API_BASE_URL nao configurada.",
      },
      { status: 500 },
    );
  }

  const weekPath = getWeekPath();
  const upstreamUrl = new URL(weekPath, baseUrl);

  const weekStart = request.nextUrl.searchParams.get("week_start");
  const weekEnd = request.nextUrl.searchParams.get("week_end");

  if (weekStart) {
    upstreamUrl.searchParams.set("week_start", weekStart);
    upstreamUrl.searchParams.set("start", weekStart);
    upstreamUrl.searchParams.set("semana_inicio", weekStart);
  }

  if (weekEnd) {
    upstreamUrl.searchParams.set("week_end", weekEnd);
    upstreamUrl.searchParams.set("end", weekEnd);
    upstreamUrl.searchParams.set("semana_fim", weekEnd);
  }

  try {
    const response = await axios.get(upstreamUrl.toString(), {
      proxy: false,
      timeout: 15000,
      validateStatus: () => true,
      headers: {
        Accept: "application/json",
      },
    });

    const contentType = String(response.headers["content-type"] ?? "");
    const isJson = contentType.includes("application/json");

    if (!isJson) {
      return NextResponse.json(
        {
          ok: false,
          status: response.status,
          message: "API do War Room retornou conteudo nao JSON.",
          preview: String(response.data ?? "").slice(0, 300),
        },
        { status: response.status >= 400 ? response.status : 502 },
      );
    }

    return NextResponse.json(
      {
        ok: response.status >= 200 && response.status < 300,
        upstreamStatus: response.status,
        data: response.data,
      },
      { status: response.status },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Falha ao consultar API do War Room.",
        error: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 502 },
    );
  }
}
