"use client";

import {
  MonthlyFrenteSummary,
  MonthlySectorSummary,
  MonthlyWeekSummary,
  PersistedMetricRow,
  SectorKey,
  WeekMetric,
} from "@/types/dashboard";
import { hasSupabaseConfig, supabaseClient } from "@/lib/supabase";
import { supabaseSchema } from "@/lib/supabase";
import { formatWeekShortLabel, getWeekRange, toISODate } from "@/lib/date";
import { sectorConfigs } from "@/lib/default-data";

const STORAGE_PREFIX = "war-room-semanal";
const WEEK_SUMMARY_TABLE = "war_room_week_summary";
const DAILY_SNAPSHOT_TABLE = "war_room_daily_snapshot";
const PROGRAMACAO_SNAPSHOT_TABLE = "war_room_programacao_snapshot";
const MONTH_SUMMARY_TABLE = "war_room_month_summary";

const uniqueSchemas = (schemas: string[]): string[] => {
  const normalized = schemas
    .map((value) => String(value || "").trim())
    .filter((value) => value.length > 0);
  return Array.from(new Set(normalized));
};

// Prefer configured consolidated schema first, then fallback to public.
const REPORT_SCHEMA_CANDIDATES = uniqueSchemas([supabaseSchema, "public"]);
const SETORES_SCHEMA_CANDIDATES = uniqueSchemas([supabaseSchema, "public"]);

type SnapshotPayloadItem = {
  frente?: string;
  programado?: number;
  realizado?: number;
  programado_pecas?: number;
  realizado_pecas?: number;
};

type WeekSummaryRow = {
  week_start: string;
  week_end: string;
  total_programado: number;
  total_realizado: number;
  total_programado_pecas?: number;
  total_realizado_pecas?: number;
  payload: unknown;
};

type MonthSummaryRow = {
  month_start?: string;
  month_end?: string;
  total_programado?: number;
  total_realizado?: number;
  total_programado_pecas?: number;
  total_realizado_pecas?: number;
  payload?: unknown;
  [key: string]: unknown;
};

type WarRoomRawRecord = Record<string, unknown>;

type WarRoomMetricRow = {
  setor: SectorKey;
  frente: string;
  programado: number; // volume
  realizado: number; // volume
  programadoPecas: number;
  realizadoPecas: number;
};

type DailySnapshotPayloadItem = Record<string, unknown>;

type DailySnapshotRow = {
  dia: string;
  total_programado?: number | null;
  total_realizado?: number | null;
  payload: unknown;
  updated_at?: string | null;
};

type ProgramacaoSnapshotRow = {
  dia: string;
  payload: unknown;
  updated_at?: string | null;
};

type WeeklyPayloadSummaryRow = {
  inicio: string;
  fim: string;
  setor: string;
  total_programado: number;
  total_realizado: number;
  total_programado_pecas: number;
  total_realizado_pecas: number;
};

type WarRoomSnapshotApiResponse = {
  ok?: boolean;
  weekly?: WeekSummaryRow[];
  monthly?: MonthSummaryRow[];
};

const buildKey = (weekStart: string) => `${STORAGE_PREFIX}:${weekStart}`;

const tableRef = (schemaName: string, tableName: string) => {
  if (!supabaseClient) return null;
  return schemaName === "public"
    ? supabaseClient.from(tableName)
    : supabaseClient.schema(schemaName).from(tableName);
};

const syncFromPublicIfAvailable = async (): Promise<void> => {
  // No-op by design while project is pinned to public schema only.
  return;
};

const fetchSnapshotFromServer = async (
  weekStart?: string,
  weekEnd?: string,
  monthStart?: string,
  monthEnd?: string,
): Promise<{ weekly: WeekSummaryRow[]; monthly: MonthSummaryRow[] }> => {
  if (typeof window === "undefined") {
    return { weekly: [], monthly: [] };
  }

  const params = new URLSearchParams();
  if (weekStart) params.set("week_start", weekStart);
  if (weekEnd) params.set("week_end", weekEnd);
  if (monthStart) params.set("month_start", monthStart);
  if (monthEnd) params.set("month_end", monthEnd);

  const response = await fetch(`/api/war-room-snapshot?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
  });
  if (!response.ok) return { weekly: [], monthly: [] };

  const data = (await response.json()) as WarRoomSnapshotApiResponse;
  return {
    weekly: Array.isArray(data.weekly) ? data.weekly : [],
    monthly: Array.isArray(data.monthly) ? data.monthly : [],
  };
};

const percent = (programados: number, realizados: number): number => {
  if (programados <= 0) return realizados > 0 ? 100 : 0;
  return Math.round((realizados / programados) * 100);
};

const normalizeMojibake = (value: string): string =>
  value
    .replace(/Ã‡ÃƒO/gi, "cao")
    .replace(/Ã‡Ã£O/gi, "cao")
    .replace(/Ã‡Ã..O/gi, "cao")
    .replace(/Ã§Ã£o/gi, "cao")
    .replace(/Ã‡/gi, "c")
    .replace(/Ã§/gi, "c")
    .replace(/Ãƒ/gi, "a")
    .replace(/Ã¡|Ã¢|Ã£|Ã /gi, "a")
    .replace(/Ã‰|ÃŠ|Ã©|Ãª/gi, "e")
    .replace(/Ã“|Ã”|Ã³|Ã´/gi, "o")
    .replace(/Ãš|Ãº/gi, "u");

const normalizeLabel = (value: string): string =>
  normalizeMojibake(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const frenteKey = (value: string): string => normalizeLabel(value);
const mapSnapshotFrente = (rawLabel: string): { setor: SectorKey; frente: string } | null => {
  const label = normalizeLabel(rawLabel);

  if (label === "concretagem formas" || label === "concretagem forma") {
    return { setor: "pcp", frente: "Concretagem Forma" };
  }

  if (label === "concretagem painel") {
    return { setor: "pcp", frente: "Concretagem Painel" };
  }

  if (label === "concretagem pista") {
    return { setor: "pcp", frente: "Concretagem Pista" };
  }

  if (label === "acabamento") {
    return { setor: "pcp", frente: "Acabamento" };
  }

  if (label === "expedicao") {
    return { setor: "logistica", frente: "Expedição" };
  }

  if (label === "escoamento") {
    return { setor: "logistica", frente: "Escoamento" };
  }

  if (label === "armacao") {
    return { setor: "pcp", frente: "Armação" };
  }

  if (label === "montagem") {
    return { setor: "obras", frente: "Montagem" };
  }

  return null;
};

const normalizeSector = (value: string): SectorKey => {
  const lower = normalizeLabel(value);
  if (lower.includes("pcp")) return "pcp";
  if (lower.includes("log")) return "logistica";
  const mapped = mapSnapshotFrente(value);
  if (mapped) return mapped.setor;
  return "obras";
};

const resolveMonthlySector = (rawLabel: string): SectorKey | null => {
  const mapped = mapSnapshotFrente(rawLabel);
  if (mapped) return mapped.setor;

  const label = normalizeLabel(rawLabel);
  if (!label) return null;

  if (label.includes("pcp")) return "pcp";
  if (label.includes("log")) return "logistica";
  if (label.includes("rdo") || label.includes("obra") || label.includes("montagem")) return "obras";
  return null;
};

const toSummarySetorName = (value: string): string => normalizeLabel(value).toUpperCase();

const buildWeeklyPayloadSummary = (
  weekStart: string,
  weekEnd: string,
  rows: Array<{ frente: string; programado: number; realizado: number; programadoPecas: number; realizadoPecas: number }>,
): WeeklyPayloadSummaryRow[] => {
  const grouped = new Map<string, { totalProgramado: number; totalRealizado: number; totalProgramadoPecas: number; totalRealizadoPecas: number }>();

  for (const row of rows) {
    const setor = toSummarySetorName(row.frente);
    const current = grouped.get(setor) ?? {
      totalProgramado: 0,
      totalRealizado: 0,
      totalProgramadoPecas: 0,
      totalRealizadoPecas: 0,
    };
    current.totalProgramado += Number.isFinite(row.programado) ? row.programado : 0;
    current.totalRealizado += Number.isFinite(row.realizado) ? row.realizado : 0;
    current.totalProgramadoPecas += Number.isFinite(row.programadoPecas) ? row.programadoPecas : 0;
    current.totalRealizadoPecas += Number.isFinite(row.realizadoPecas) ? row.realizadoPecas : 0;
    grouped.set(setor, current);
  }

  return Array.from(grouped.entries()).map(([setor, totals]) => ({
    inicio: weekStart,
    fim: weekEnd,
    setor,
    total_programado: totals.totalProgramado,
    total_realizado: totals.totalRealizado,
    total_programado_pecas: totals.totalProgramadoPecas,
    total_realizado_pecas: totals.totalRealizadoPecas,
  }));
};

const mergeWithFallback = (fallbackRows: WeekMetric[], loadedRows: WeekMetric[]): WeekMetric[] => {
  const byKey = new Map<string, { programados: number; realizados: number; programadosPecas: number; realizadosPecas: number }>();

  for (const row of loadedRows) {
    const key = `${normalizeSector(row.setor)}:${frenteKey(row.frente)}`;
    const current = byKey.get(key) ?? { programados: 0, realizados: 0, programadosPecas: 0, realizadosPecas: 0 };
    current.programados += Number(row.programados) || 0;
    current.realizados += Number(row.realizados) || 0;
    current.programadosPecas += Number(row.programadosPecas) || 0;
    current.realizadosPecas += Number(row.realizadosPecas) || 0;
    byKey.set(key, current);
  }

  return fallbackRows.map((base) => {
    const key = `${base.setor}:${frenteKey(base.frente)}`;
    const found = byKey.get(key);

    if (!found) {
      return base;
    }

    return {
      setor: base.setor,
      frente: base.frente,
      programados: found.programados,
      realizados: found.realizados,
      programadosPecas: found.programadosPecas,
      realizadosPecas: found.realizadosPecas,
    };
  });
};

const mapWarRoomRowsToWeekMetrics = (rows: WarRoomMetricRow[]): WeekMetric[] =>
  rows.map((row) => ({
    setor: row.setor,
    frente: row.frente,
    programados: row.programado,
    realizados: row.realizado,
    programadosPecas: row.programadoPecas,
    realizadosPecas: row.realizadoPecas,
  }));

const applyWeeklyPieceTotals = (
  rows: WeekMetric[],
  totalProgramadoPecas: number,
  totalRealizadoPecas: number,
): WeekMetric[] => {
  const currentProgramadoPecas = rows.reduce((acc, row) => acc + (Number(row.programadosPecas) || 0), 0);
  const currentRealizadoPecas = rows.reduce((acc, row) => acc + (Number(row.realizadosPecas) || 0), 0);

  if (
    rows.length === 0 ||
    (currentProgramadoPecas >= totalProgramadoPecas && currentRealizadoPecas >= totalRealizadoPecas)
  ) {
    return rows;
  }

  const calcWeightTotal = (list: WeekMetric[], key: "programados" | "realizados") =>
    list.reduce((acc, row) => acc + Math.max(0, Number(row[key]) || 0), 0);

  const totalProgramados = calcWeightTotal(rows, "programados");
  const totalRealizados = calcWeightTotal(rows, "realizados");
  const evenWeight = rows.length > 0 ? 1 / rows.length : 0;

  return rows.map((row) => {
    const programadoWeight =
      totalProgramados > 0 ? Math.max(0, (Number(row.programados) || 0) / totalProgramados) : evenWeight;
    const realizadoWeight =
      totalRealizados > 0 ? Math.max(0, (Number(row.realizados) || 0) / totalRealizados) : evenWeight;

    const nextProgramadoPecas =
      currentProgramadoPecas > 0
        ? Number(row.programadosPecas) || 0
        : Math.round(totalProgramadoPecas * programadoWeight);
    const nextRealizadoPecas =
      currentRealizadoPecas > 0
        ? Number(row.realizadosPecas) || 0
        : Math.round(totalRealizadoPecas * realizadoWeight);

    return {
      ...row,
      programadosPecas: nextProgramadoPecas,
      realizadosPecas: nextRealizadoPecas,
    };
  });
};

const snapshotToWeekMetrics = (
  rows: WeekSummaryRow[],
  weekStart: string,
  weekEnd: string,
  fallbackRows: WeekMetric[],
): WeekMetric[] => {
  const merged = new Map<string, WeekMetric>();

  for (const row of rows) {
    const payloadRows = normalizeWarRoomRows(row.payload, weekStart, weekEnd, fallbackRows);
    const payloadProgramado = payloadRows.reduce((acc, item) => acc + (Number(item.programado) || 0), 0);
    const payloadRealizado = payloadRows.reduce((acc, item) => acc + (Number(item.realizado) || 0), 0);
    const targetProgramado = Number(row.total_programado) || 0;
    const targetRealizado = Number(row.total_realizado) || 0;
    const programadoFactor =
      payloadProgramado > 0 && targetProgramado > 0 ? targetProgramado / payloadProgramado : 1;
    const realizadoFactor =
      payloadRealizado > 0 && targetRealizado > 0 ? targetRealizado / payloadRealizado : 1;

    for (const payloadRow of payloadRows) {
      const key = `${payloadRow.setor}:${frenteKey(payloadRow.frente)}`;
      const current = merged.get(key) ?? {
        setor: payloadRow.setor,
        frente: payloadRow.frente,
        programados: 0,
        realizados: 0,
        programadosPecas: 0,
        realizadosPecas: 0,
      };
      current.programados += (Number(payloadRow.programado) || 0) * programadoFactor;
      current.realizados += (Number(payloadRow.realizado) || 0) * realizadoFactor;
      current.programadosPecas += Number(payloadRow.programadoPecas) || 0;
      current.realizadosPecas += Number(payloadRow.realizadoPecas) || 0;
      merged.set(key, current);
    }
  }

  return Array.from(merged.values());
};

const fetchWeeklySnapshotRows = async (
  weekStart: string,
  weekEnd: string,
): Promise<WeekSummaryRow[]> => {
  if (!supabaseClient) {
    return [];
  }

  for (const schemaName of REPORT_SCHEMA_CANDIDATES) {
    const queryRef = tableRef(schemaName, WEEK_SUMMARY_TABLE);
    if (!queryRef) continue;
    const { data, error } = await queryRef
      .select("week_start, week_end, total_programado, total_realizado, total_programado_pecas, total_realizado_pecas, payload")
      .lte("week_start", weekEnd)
      .gte("week_end", weekStart)
      .order("week_start", { ascending: false });

    if (!error && data && data.length > 0) {
      return data as WeekSummaryRow[];
    }
  }

  return [];
};

const getNumeric = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const pickString = (record: WarRoomRawRecord, keys: string[]): string => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return "";
};

const pickNumber = (record: WarRoomRawRecord, keys: string[]): number => {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null) {
      const parsed = getNumeric(value);
      if (parsed > 0) return parsed;
      if (parsed === 0) return 0;
    }
  }

  return 0;
};

const pickMaxNumber = (record: WarRoomRawRecord, keys: string[]): number => {
  let max = 0;
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null) {
      const parsed = getNumeric(value);
      if (parsed > max) max = parsed;
    }
  }
  return max;
};

const parseDateMaybe = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const brDateOnly = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brDateOnly) {
    const [, day, month, year] = brDateOnly;
    return `${year}-${month}-${day}`;
  }
  const brDateTime = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (brDateTime) {
    const [, day, month, year, hh, mm, ss] = brDateTime;
    const isoLike = `${year}-${month}-${day}T${hh}:${mm}:${ss ?? "00"}`;
    const date = new Date(isoLike);
    if (!Number.isNaN(date.getTime())) {
      return `${year}-${month}-${day}`;
    }
  }
  const isoDateOnly = value.match(/^\d{4}-\d{2}-\d{2}$/);
  if (isoDateOnly) return value;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getSnapshotNumber = (record: DailySnapshotPayloadItem, keys: string[]): number => {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null) {
      const parsed =
        typeof value === "string"
          ? Number(value.replace(",", ".").replace(/[^\d.-]/g, ""))
          : Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return 0;
};

const getSnapshotMaxNumber = (record: DailySnapshotPayloadItem, keys: string[]): number => {
  let max = 0;

  for (const key of keys) {
    const value = getSnapshotNumber(record, [key]);
    if (value > max) {
      max = value;
    }
  }

  return max;
};

const getSnapshotSumNumber = (record: DailySnapshotPayloadItem, keys: string[]): number =>
  keys.reduce((acc, key) => acc + getSnapshotNumber(record, [key]), 0);

const parseDailySnapshotPayload = (payload: unknown): DailySnapshotPayloadItem[] => {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is DailySnapshotPayloadItem => typeof item === "object" && item !== null);
  }

  if (typeof payload === "string") {
    try {
      const parsed = JSON.parse(payload);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is DailySnapshotPayloadItem => typeof item === "object" && item !== null);
      }
    } catch {
      return [];
    }
  }

  return [];
};

const inferSetorFromFrente = (frente: string, fallbackRows: WeekMetric[]): SectorKey | null => {
  const normalizedFrente = normalizeLabel(frente);
  const matched = fallbackRows.find((entry) => normalizeLabel(entry.frente) === normalizedFrente);
  return matched?.setor ?? null;
};

const toRawArray = (payload: unknown): WarRoomRawRecord[] => {
  if (typeof payload === "string") {
    try {
      const parsed = JSON.parse(payload);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is WarRoomRawRecord => typeof item === "object" && item !== null);
      }
      if (parsed && typeof parsed === "object") {
        payload = parsed;
      } else {
        return [];
      }
    } catch {
      return [];
    }
  }

  if (Array.isArray(payload)) {
    return payload.filter((item): item is WarRoomRawRecord => typeof item === "object" && item !== null);
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const source = payload as Record<string, unknown>;

  const listCandidates = [source.data, source.items, source.rows, source.result, source.results, source.setores];
  for (const candidate of listCandidates) {
    if (Array.isArray(candidate)) {
      return candidate.filter((item): item is WarRoomRawRecord => typeof item === "object" && item !== null);
    }
  }

  if (Array.isArray(source.frentes)) {
    return source.frentes.filter((item): item is WarRoomRawRecord => typeof item === "object" && item !== null);
  }

  const sectorKeys: SectorKey[] = ["pcp", "logistica", "obras"];
  const rows: WarRoomRawRecord[] = [];

  for (const sectorKey of sectorKeys) {
    const sectorData = source[sectorKey];

    if (Array.isArray(sectorData)) {
      for (const item of sectorData) {
        if (typeof item === "object" && item !== null) {
          rows.push({ setor: sectorKey, ...(item as WarRoomRawRecord) });
        }
      }
      continue;
    }

    if (sectorData && typeof sectorData === "object") {
      const sectorObject = sectorData as Record<string, unknown>;
      for (const [frente, valores] of Object.entries(sectorObject)) {
        if (typeof valores === "object" && valores !== null) {
          rows.push({ setor: sectorKey, frente, ...(valores as WarRoomRawRecord) });
        }
      }
    }
  }

  return rows;
};

const normalizeWarRoomRows = (
  payload: unknown,
  weekStart: string,
  weekEnd: string,
  fallbackRows: WeekMetric[],
): WarRoomMetricRow[] => {
  const rawRows = toRawArray(payload);
  const allowedFrentes = new Map(
    fallbackRows.map((row) => [`${row.setor}:${frenteKey(row.frente)}`, row.frente]),
  );
  const normalized = new Map<string, WarRoomMetricRow>();

  for (const row of rawRows) {
    const setorRaw = pickString(row, ["setor", "sector", "departamento", "area"]);

    const rangeStart =
      parseDateMaybe(row.inicio) ??
      parseDateMaybe(row.week_start) ??
      parseDateMaybe(row.semana_inicio) ??
      parseDateMaybe(row.start);
    const rangeEnd =
      parseDateMaybe(row.fim) ??
      parseDateMaybe(row.week_end) ??
      parseDateMaybe(row.semana_fim) ??
      parseDateMaybe(row.end);

    // Some upstream datasets return fixed weekly windows that may overlap the requested UI week.
    // Keep rows when date ranges overlap; discard only when completely outside.
    if (rangeStart && rangeEnd && (rangeEnd < weekStart || rangeStart > weekEnd)) {
      continue;
    }

    const frente = pickString(row, ["frente", "atividade", "activity", "nome", "item"]);

    const inferredSetor = !setorRaw && frente ? inferSetorFromFrente(frente, fallbackRows) : null;
    const setor = setorRaw ? normalizeSector(setorRaw) : inferredSetor;

    if (!setor) {
      continue;
    }

    if (!frente) {
      const mapped = setorRaw ? mapSnapshotFrente(setorRaw) : null;
      if (!mapped) continue;

      const weeklyProgramado = pickNumber(row, [
        "total_programado",
        "programados",
        "programado",
        "planned",
        "qtd_programada",
      ]);
      const weeklyRealizado = pickNumber(row, [
        "total_realizado",
        "realizados",
        "realizado",
        "done",
        "qtd_realizada",
      ]);
      const weeklyProgramadoPecasBase = pickNumber(row, [
        "total_programado_pecas",
        "qtd_programada",
        "q_programado",
        "programados_pecas",
        "programado_pecas",
      ]);
      const weeklyProgramadoPecas = Math.max(
        weeklyProgramadoPecasBase,
        pickMaxNumber(row, ["qProgHoje"]),
      );
      const weeklyRealizadoPecasBase = pickNumber(row, [
        "total_realizado_pecas",
        "qtd_realizada",
        "q_realizado",
        "realizados_pecas",
        "realizado_pecas",
      ]);
      const weeklyRealizadoPecas = Math.max(
        weeklyRealizadoPecasBase,
        pickMaxNumber(row, ["qReal8h", "qReal13h", "qReal18h"]),
      );

      const weeklyKey = `${mapped.setor}:${frenteKey(mapped.frente)}`;
      const current = normalized.get(weeklyKey) ?? {
        setor: mapped.setor,
        frente: mapped.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };
      current.programado += weeklyProgramado;
      current.realizado += weeklyRealizado;
      current.programadoPecas += weeklyProgramadoPecas;
      current.realizadoPecas += weeklyRealizadoPecas;
      normalized.set(weeklyKey, current);
      continue;
    }

    const dateValue =
      parseDateMaybe(row.data_referencia) ??
      parseDateMaybe(row.data) ??
      parseDateMaybe(row.date) ??
      parseDateMaybe(row.created_at);

    if (dateValue && (dateValue < weekStart || dateValue > weekEnd)) {
      continue;
    }

    const programado = pickNumber(row, ["programados", "programado", "planned", "total_programado", "qtd_programada"]);
    const realizado = pickNumber(row, ["realizados", "realizado", "done", "total_realizado", "qtd_realizada"]);
    const programadoPecasBase = pickNumber(row, [
      "total_programado_pecas",
      "qtd_programada",
      "q_programado",
      "programados_pecas",
      "programado_pecas",
    ]);
    const programadoPecas = Math.max(programadoPecasBase, pickMaxNumber(row, ["qProgHoje"]));
    const realizadoPecasBase = pickNumber(row, [
      "total_realizado_pecas",
      "qtd_realizada",
      "q_realizado",
      "realizados_pecas",
      "realizado_pecas",
    ]);
    const realizadoPecas = Math.max(
      realizadoPecasBase,
      pickMaxNumber(row, ["qReal8h", "qReal13h", "qReal18h"]),
    );

    const directKey = `${setor}:${frenteKey(frente)}`;
    const canonicalFrente = allowedFrentes.get(directKey);

    if (canonicalFrente) {
      const current = normalized.get(directKey) ?? {
        setor,
        frente: canonicalFrente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };
      current.programado += programado;
      current.realizado += realizado;
      current.programadoPecas += programadoPecas;
      current.realizadoPecas += realizadoPecas;
      normalized.set(directKey, current);
      continue;
    }

    const matchedFallback = fallbackRows.find(
      (entry) => entry.setor === setor && frenteKey(entry.frente) === frenteKey(frente),
    );

    if (matchedFallback) {
      const fallbackKey = `${setor}:${frenteKey(matchedFallback.frente)}`;
      const current = normalized.get(fallbackKey) ?? {
        setor,
        frente: matchedFallback.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };
      current.programado += programado;
      current.realizado += realizado;
      current.programadoPecas += programadoPecas;
      current.realizadoPecas += realizadoPecas;
      normalized.set(fallbackKey, current);
    }
  }

  return Array.from(normalized.values());
};

const upsertSnapshotRows = async (
  weekStart: string,
  weekEnd: string,
  monthLabel: string,
  sourceLabel: string,
  rows: WarRoomMetricRow[],
): Promise<boolean> => {
  if (!supabaseClient || rows.length === 0) {
    return false;
  }

  const frentes: SnapshotPayloadItem[] = [];
  let totalProgramado = 0;
  let totalRealizado = 0;
  let totalProgramadoPecas = 0;
  let totalRealizadoPecas = 0;

  for (const row of rows) {
    const programado = Number.isFinite(row.programado) ? row.programado : 0;
    const realizado = Number.isFinite(row.realizado) ? row.realizado : 0;

    totalProgramado += programado;
    totalRealizado += realizado;
    totalProgramadoPecas += Number.isFinite(row.programadoPecas) ? row.programadoPecas : 0;
    totalRealizadoPecas += Number.isFinite(row.realizadoPecas) ? row.realizadoPecas : 0;
    frentes.push({
      frente: row.frente,
      programado,
      realizado,
      programado_pecas: Number.isFinite(row.programadoPecas) ? row.programadoPecas : 0,
      realizado_pecas: Number.isFinite(row.realizadoPecas) ? row.realizadoPecas : 0,
    });
  }

  const snapshotRow = {
    week_start: weekStart,
    week_end: weekEnd,
    total_programado: Math.round(totalProgramado),
    total_realizado: Math.round(totalRealizado),
    total_programado_pecas: Math.round(totalProgramadoPecas),
    total_realizado_pecas: Math.round(totalRealizadoPecas),
    payload: buildWeeklyPayloadSummary(
      weekStart,
      weekEnd,
      frentes.map((item) => ({
        frente: String(item.frente ?? ""),
        programado: Number(item.programado ?? 0),
        realizado: Number(item.realizado ?? 0),
        programadoPecas: Number(item.programado_pecas ?? 0),
        realizadoPecas: Number(item.realizado_pecas ?? 0),
      })),
    ),
  };

  for (const schemaName of REPORT_SCHEMA_CANDIDATES) {
    const queryRef = tableRef(schemaName, WEEK_SUMMARY_TABLE);
    if (!queryRef) continue;
    const { error } = await queryRef.upsert(snapshotRow, { onConflict: "week_start" });
    if (!error) return true;
  }

  return false;
};

const fetchWarRoomRowsFromApi = async (
  weekStart: string,
  weekEnd: string,
  fallbackRows: WeekMetric[],
): Promise<WarRoomMetricRow[]> => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const response = await fetch(
      `/api/war-room-week?week_start=${encodeURIComponent(weekStart)}&week_end=${encodeURIComponent(weekEnd)}`,
      { cache: "no-store", signal: controller.signal },
    );
    clearTimeout(timeout);

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as { ok?: boolean; data?: unknown };
    const sourceData = payload?.data ?? payload;

    // Explicit parser for upstream object format:
    // { dias: [...], setores: [{ setor, programado, realizado, q_programado, q_realizado }] }
    if (sourceData && typeof sourceData === "object" && Array.isArray((sourceData as Record<string, unknown>).setores)) {
      const explicitRows = new Map<string, WarRoomMetricRow>();
      const setores = (sourceData as { setores: Array<Record<string, unknown>> }).setores;

      for (const record of setores) {
        const setorRaw = typeof record.setor === "string" ? record.setor : "";
        if (!setorRaw) continue;

        const mapped = mapSnapshotFrente(setorRaw);
        if (!mapped) continue;

        const programado = getNumeric(record.programado ?? record.total_programado);
        const realizado = getNumeric(record.realizado ?? record.total_realizado);
        const programadoPecas = getNumeric(record.q_programado ?? record.qtd_programada);
        const realizadoPecas = getNumeric(record.q_realizado ?? record.qtd_realizada);

        const key = `${mapped.setor}:${frenteKey(mapped.frente)}`;
        const current = explicitRows.get(key) ?? {
          setor: mapped.setor,
          frente: mapped.frente,
          programado: 0,
          realizado: 0,
          programadoPecas: 0,
          realizadoPecas: 0,
        };

        current.programado += programado;
        current.realizado += realizado;
        current.programadoPecas += programadoPecas;
        current.realizadoPecas += realizadoPecas;
        explicitRows.set(key, current);
      }

      if (explicitRows.size > 0) {
        return Array.from(explicitRows.values());
      }
    }

    // Explicit parser for upstream weekly aggregate format:
    // [{ inicio, fim, setor, total_programado, total_realizado }]
    if (Array.isArray(sourceData)) {
      const explicitRows = new Map<string, WarRoomMetricRow>();

      for (const item of sourceData) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;

        const setorRaw = typeof record.setor === "string" ? record.setor : "";
        if (!setorRaw) continue;

        const mapped = mapSnapshotFrente(setorRaw);
        if (!mapped) continue;

        const rangeStart = parseDateMaybe(record.inicio) ?? parseDateMaybe(record.week_start) ?? parseDateMaybe(record.semana_inicio);
        const rangeEnd = parseDateMaybe(record.fim) ?? parseDateMaybe(record.week_end) ?? parseDateMaybe(record.semana_fim);
        if (rangeStart && rangeEnd && (rangeEnd < weekStart || rangeStart > weekEnd)) {
          continue;
        }

        const programado = getNumeric(record.total_programado);
        const realizado = getNumeric(record.total_realizado);
        const programadoPecas = getNumeric(
          record.total_programado_pecas ?? record.q_programado ?? record.qtd_programada,
        );
        const realizadoPecas = getNumeric(
          record.total_realizado_pecas ?? record.q_realizado ?? record.qtd_realizada,
        );
        const key = `${mapped.setor}:${frenteKey(mapped.frente)}`;
        const current = explicitRows.get(key) ?? {
          setor: mapped.setor,
          frente: mapped.frente,
          programado: 0,
          realizado: 0,
          programadoPecas: 0,
          realizadoPecas: 0,
        };
        current.programado += programado;
        current.realizado += realizado;
        current.programadoPecas += programadoPecas;
        current.realizadoPecas += realizadoPecas;
        explicitRows.set(key, current);
      }

      if (explicitRows.size > 0) {
        return Array.from(explicitRows.values());
      }
    }

    return normalizeWarRoomRows(sourceData, weekStart, weekEnd, fallbackRows);
  } catch {
    return [];
  }
};

const fetchDailySnapshotRowsFromSupabase = async (
  weekStart: string,
  weekEnd: string,
): Promise<DailySnapshotRow[]> => {
  if (!supabaseClient) {
    return [];
  }

  for (const schemaName of SETORES_SCHEMA_CANDIDATES) {
    const queryRef = tableRef(schemaName, DAILY_SNAPSHOT_TABLE);
    if (!queryRef) continue;
    const { data, error } = await queryRef
      .select("dia, total_programado, total_realizado, payload, updated_at")
      .gte("dia", weekStart)
      .lte("dia", weekEnd)
      .order("dia", { ascending: true });

    if (!error && data && data.length > 0) {
      return data as DailySnapshotRow[];
    }
  }

  return [];
};

const fetchProgramacaoSnapshotRowsFromSupabase = async (
  weekStart: string,
  weekEnd: string,
): Promise<ProgramacaoSnapshotRow[]> => {
  if (!supabaseClient) {
    return [];
  }

  for (const schemaName of SETORES_SCHEMA_CANDIDATES) {
    const queryRef = tableRef(schemaName, PROGRAMACAO_SNAPSHOT_TABLE);
    if (!queryRef) continue;
    const { data, error } = await queryRef
      .select("dia, payload, updated_at")
      .gte("dia", weekStart)
      .lte("dia", weekEnd)
      .order("dia", { ascending: true });

    if (!error && data && data.length > 0) {
      return data as ProgramacaoSnapshotRow[];
    }
  }

  return [];
};

const fetchWarRoomRowsFromDailySnapshots = async (
  weekStart: string,
  weekEnd: string,
  fallbackRows: WeekMetric[],
): Promise<WarRoomMetricRow[]> => {
  const [sourceRows, programacaoRows] = await Promise.all([
    fetchDailySnapshotRowsFromSupabase(weekStart, weekEnd),
    fetchProgramacaoSnapshotRowsFromSupabase(weekStart, weekEnd),
  ]);

  if (sourceRows.length === 0) {
    if (programacaoRows.length === 0) {
      return [];
    }
  }

  const latestByDay = new Map<string, DailySnapshotRow>();
  for (const row of sourceRows) {
    const day = String(row.dia);
    const current = latestByDay.get(day);
    if (!current) {
      latestByDay.set(day, row);
      continue;
    }

    const currentUpdated = new Date(current.updated_at ?? `${day}T00:00:00Z`).getTime();
    const candidateUpdated = new Date(row.updated_at ?? `${day}T00:00:00Z`).getTime();
    if (candidateUpdated >= currentUpdated) {
      latestByDay.set(day, row);
    }
  }

  const rows = Array.from(latestByDay.values()).sort((a, b) => String(a.dia).localeCompare(String(b.dia)));
  const allowed = new Set(fallbackRows.map((row) => `${row.setor}:${frenteKey(row.frente)}`));
  const merged = new Map<string, WarRoomMetricRow>();

  for (const row of rows) {
    const normalizedRows = normalizeWarRoomRows(row.payload, weekStart, weekEnd, fallbackRows);
    for (const normalized of normalizedRows) {
      const key = `${normalized.setor}:${frenteKey(normalized.frente)}`;
      const current = merged.get(key) ?? {
        setor: normalized.setor,
        frente: normalized.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };
      current.programado += normalized.programado;
      current.realizado += normalized.realizado;
      current.programadoPecas += normalized.programadoPecas;
      current.realizadoPecas += normalized.realizadoPecas;
      merged.set(key, current);
    }

    if (normalizedRows.length > 0) {
      continue;
    }

    const payloadItems = parseDailySnapshotPayload(row.payload);
    for (const item of payloadItems) {
      const rawSetor = typeof item.setor === "string" ? item.setor : "";
      if (!rawSetor) continue;

      const mapped = mapSnapshotFrente(rawSetor);
      if (!mapped) continue;

      const key = `${mapped.setor}:${frenteKey(mapped.frente)}`;
      if (!allowed.has(key)) continue;

      const programadoPecas = getSnapshotMaxNumber(item, ["qProgHoje", "q_programado", "qProgOntem"]);
      const programadoVolume = getSnapshotMaxNumber(item, ["progHoje", "total_programado", "progOntem"]);
      const programado =
        programadoVolume > 0 ? programadoVolume : getSnapshotMaxNumber(item, ["programado", "programados"]);

      const realizadoPecas = getSnapshotSumNumber(item, ["qReal8h", "qReal13h", "qReal18h"]);
      const realizadoVolume = getSnapshotSumNumber(item, ["realHoje8h", "realHoje13h", "realHoje18h"]);
      const realizadoFallback = getSnapshotMaxNumber(item, ["realOntem", "total_realizado", "realizado", "realizados"]);
      const realizado = realizadoVolume > 0 ? realizadoVolume : realizadoFallback;

      const current = merged.get(key) ?? {
        setor: mapped.setor,
        frente: mapped.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };

      current.programado += programado;
      current.realizado += realizado;
      current.programadoPecas += programadoPecas;
      current.realizadoPecas += realizadoPecas;
      merged.set(key, current);
    }
  }

  const latestProgramacaoByDay = new Map<string, ProgramacaoSnapshotRow>();
  for (const row of programacaoRows) {
    const day = String(row.dia);
    const current = latestProgramacaoByDay.get(day);
    if (!current) {
      latestProgramacaoByDay.set(day, row);
      continue;
    }

    const currentUpdated = new Date(current.updated_at ?? `${day}T00:00:00Z`).getTime();
    const candidateUpdated = new Date(row.updated_at ?? `${day}T00:00:00Z`).getTime();
    if (candidateUpdated >= currentUpdated) {
      latestProgramacaoByDay.set(day, row);
    }
  }

  const programacaoOrderedRows = Array.from(latestProgramacaoByDay.values()).sort((a, b) =>
    String(a.dia).localeCompare(String(b.dia)),
  );

  for (const row of programacaoOrderedRows) {
    const normalizedRows = normalizeWarRoomRows(row.payload, weekStart, weekEnd, fallbackRows);
    for (const normalized of normalizedRows) {
      const key = `${normalized.setor}:${frenteKey(normalized.frente)}`;
      const current = merged.get(key) ?? {
        setor: normalized.setor,
        frente: normalized.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };
      current.programado += normalized.programado;
      current.programadoPecas += normalized.programadoPecas;
      merged.set(key, current);
    }

    if (normalizedRows.length > 0) {
      continue;
    }

    const payloadItems = parseDailySnapshotPayload(row.payload);
    for (const item of payloadItems) {
      const rawSetor = typeof item.setor === "string" ? item.setor : "";
      if (!rawSetor) continue;

      const mapped = mapSnapshotFrente(rawSetor);
      if (!mapped) continue;

      const key = `${mapped.setor}:${frenteKey(mapped.frente)}`;
      if (!allowed.has(key)) continue;

      const programadoPecas = getSnapshotMaxNumber(item, ["qProgHoje", "q_programado", "qProgOntem"]);
      const programadoVolume = getSnapshotMaxNumber(item, ["progHoje", "total_programado", "progOntem"]);
      const programado =
        programadoVolume > 0 ? programadoVolume : getSnapshotMaxNumber(item, ["programado", "programados"]);

      const current = merged.get(key) ?? {
        setor: mapped.setor,
        frente: mapped.frente,
        programado: 0,
        realizado: 0,
        programadoPecas: 0,
        realizadoPecas: 0,
      };

      current.programado += programado;
      current.programadoPecas += programadoPecas;
      merged.set(key, current);
    }
  }

  return Array.from(merged.values());
};

const refreshFromDailySnapshots = async (
  weekStart: string,
  weekEnd: string,
  monthLabel: string,
  fallbackRows: WeekMetric[],
): Promise<boolean> => {
  const rows = await fetchWarRoomRowsFromDailySnapshots(weekStart, weekEnd, fallbackRows);
  if (rows.length === 0) return false;
  return upsertSnapshotRows(weekStart, weekEnd, monthLabel, DAILY_SNAPSHOT_TABLE, rows);
};

const refreshFromWarRoomApi = async (
  weekStart: string,
  weekEnd: string,
  monthLabel: string,
  fallbackRows: WeekMetric[],
): Promise<boolean> => {
  const rows = await fetchWarRoomRowsFromApi(weekStart, weekEnd, fallbackRows);
  if (rows.length === 0) return false;
  return upsertSnapshotRows(weekStart, weekEnd, monthLabel, "war-room-api", rows);
};

export const refreshWeekSnapshot = async (
  weekStart: string,
  weekEnd: string,
  monthLabel: string,
  fallbackRows: WeekMetric[],
): Promise<void> => {
  if (!hasSupabaseConfig || !supabaseClient) {
    return;
  }

  const apiIntegrated = await refreshFromWarRoomApi(weekStart, weekEnd, monthLabel, fallbackRows);
  if (apiIntegrated) {
    return;
  }
};

export const loadMetricsForWeek = async (
  weekStart: string,
  weekEnd: string,
  _monthLabel: string,
  fallbackRows: WeekMetric[],
): Promise<WeekMetric[]> => {
  // Fonte obrigatória: snapshot semanal persistido no banco.
  // O endpoint /api/war-room-snapshot também lê do mesmo banco (server-side).
  const serverSnapshot = await fetchSnapshotFromServer(weekStart, weekEnd);
  if (serverSnapshot.weekly.length > 0) {
    const normalizedRows = snapshotToWeekMetrics(serverSnapshot.weekly, weekStart, weekEnd, fallbackRows);
    const totalProgramadoPecas = serverSnapshot.weekly.reduce(
      (acc, row) => acc + (Number(row.total_programado_pecas) || 0),
      0,
    );
    const totalRealizadoPecas = serverSnapshot.weekly.reduce(
      (acc, row) => acc + (Number(row.total_realizado_pecas) || 0),
      0,
    );
    const rowsWithPieceTotals = applyWeeklyPieceTotals(
      normalizedRows,
      totalProgramadoPecas,
      totalRealizadoPecas,
    );
    return mergeWithFallback(fallbackRows, rowsWithPieceTotals);
  }

  if (hasSupabaseConfig && supabaseClient) {
    await syncFromPublicIfAvailable();

    // Prefer persisted snapshots first (war_room/public already synchronized).
    const weeklyRows = await fetchWeeklySnapshotRows(weekStart, weekEnd);
    if (weeklyRows.length > 0) {
      const normalizedRows = snapshotToWeekMetrics(weeklyRows, weekStart, weekEnd, fallbackRows);
      const totalProgramadoPecas = weeklyRows.reduce((acc, row) => acc + (Number(row.total_programado_pecas) || 0), 0);
      const totalRealizadoPecas = weeklyRows.reduce((acc, row) => acc + (Number(row.total_realizado_pecas) || 0), 0);
      const rowsWithPieceTotals = applyWeeklyPieceTotals(
        normalizedRows,
        totalProgramadoPecas,
        totalRealizadoPecas,
      );
      return mergeWithFallback(fallbackRows, rowsWithPieceTotals);
    }
  }
  return fallbackRows;
};

export const saveMetricsForWeek = async (
  rows: PersistedMetricRow[],
): Promise<{ ok: boolean; message: string }> => {
  if (hasSupabaseConfig && supabaseClient) {
    const frentes: SnapshotPayloadItem[] = [];
    let totalProgramado = 0;
    let totalRealizado = 0;
    let totalProgramadoPecas = 0;
    let totalRealizadoPecas = 0;

    for (const row of rows) {
      totalProgramado += row.programados;
      totalRealizado += row.realizados;
      totalProgramadoPecas += row.programadosPecas ?? 0;
      totalRealizadoPecas += row.realizadosPecas ?? 0;
      frentes.push({
        frente: row.frente,
        programado: row.programados,
        realizado: row.realizados,
        programado_pecas: row.programadosPecas ?? 0,
        realizado_pecas: row.realizadosPecas ?? 0,
      });
    }

    const snapshotRow = {
      week_start: rows[0]?.week_start,
      week_end: rows[0]?.week_end,
      total_programado: totalProgramado,
      total_realizado: totalRealizado,
      total_programado_pecas: totalProgramadoPecas,
      total_realizado_pecas: totalRealizadoPecas,
      payload: buildWeeklyPayloadSummary(
        String(rows[0]?.week_start ?? ""),
        String(rows[0]?.week_end ?? ""),
        frentes.map((item) => ({
          frente: String(item.frente ?? ""),
          programado: Number(item.programado ?? 0),
          realizado: Number(item.realizado ?? 0),
          programadoPecas: Number(item.programado_pecas ?? 0),
          realizadoPecas: Number(item.realizado_pecas ?? 0),
        })),
      ),
    };

    for (const schemaName of REPORT_SCHEMA_CANDIDATES) {
      const queryRef = tableRef(schemaName, WEEK_SUMMARY_TABLE);
      if (!queryRef) continue;
      const { error } = await queryRef.upsert(snapshotRow, { onConflict: "week_start" });
      if (!error) {
        return {
          ok: true,
          message: "Semana salva no Supabase com sucesso.",
        };
      }
    }

    return {
      ok: false,
      message: "Falha ao salvar no Supabase em todos os schemas configurados.",
    };
  }

  if (typeof window === "undefined") {
    return {
      ok: false,
      message: "Nao foi possivel salvar fora do navegador.",
    };
  }

  const weekStart = rows[0]?.week_start;
  if (!weekStart) {
    return {
      ok: false,
      message: "Dados invalidos para salvar.",
    };
  }

  const localRows: WeekMetric[] = rows.map((row) => ({
    setor: row.setor,
    frente: row.frente,
    programados: row.programados,
    realizados: row.realizados,
    programadosPecas: row.programadosPecas ?? 0,
    realizadosPecas: row.realizadosPecas ?? 0,
  }));

  window.localStorage.setItem(buildKey(weekStart), JSON.stringify(localRows));

  return {
    ok: true,
    message: "Semana salva localmente.",
  };
};

export const loadMonthlySummary = async (
  monthStart: string,
  monthEnd: string,
): Promise<{ weeks: MonthlyWeekSummary[]; sectors: MonthlySectorSummary[]; frentes: MonthlyFrenteSummary[] }> => {
  const serverSnapshot = await fetchSnapshotFromServer(undefined, undefined, monthStart, monthEnd);
  let monthDataRaw: MonthSummaryRow[] | null = serverSnapshot.monthly.length > 0 ? serverSnapshot.monthly : null;
  let monthError: unknown = null;

  if (!hasSupabaseConfig || !supabaseClient) {
    if (!monthDataRaw || monthDataRaw.length === 0) {
      return { weeks: [], sectors: [], frentes: [] };
    }
  }

  await syncFromPublicIfAvailable();

  const readString = (record: Record<string, unknown>, keys: string[]): string => {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && value.trim().length > 0) {
        return value.trim();
      }
    }
    return "";
  };

  const readNumber = (record: Record<string, unknown>, keys: string[]): number => {
    for (const key of keys) {
      if (record[key] !== undefined && record[key] !== null) {
        return getNumeric(record[key]);
      }
    }
    return 0;
  };

  // Preferred source for monthly sectors: server snapshot route.
  if (!monthDataRaw || monthDataRaw.length === 0) {
    for (const schemaName of REPORT_SCHEMA_CANDIDATES) {
      const queryRef = tableRef(schemaName, MONTH_SUMMARY_TABLE);
      if (!queryRef) continue;
      const { data, error } = await queryRef
        .select("*")
        .lte("month_start", monthEnd)
        .gte("month_end", monthStart)
        .order("month_start", { ascending: true });

      if (!error && data && data.length > 0) {
        monthDataRaw = data as MonthSummaryRow[];
        monthError = null;
        break;
      }
      if (error) monthError = error;
    }
  }

  let preferredSectors: MonthlySectorSummary[] = [];
  let preferredWeeks: MonthlyWeekSummary[] = [];
  let preferredFrentes: MonthlyFrenteSummary[] = [];

  if (!monthError && monthDataRaw && monthDataRaw.length > 0) {
    const bySector = new Map<SectorKey, { programados: number; realizados: number; programadosPecas: number; realizadosPecas: number }>();
    const byFrente = new Map<string, MonthlyFrenteSummary>();
    const byDaySector = new Map<string, { dia: string; programados: number; realizados: number; updatedAt: number }>();
    const byWeekFromPayload = new Map<string, { programados: number; realizados: number; programadosPecas: number; realizadosPecas: number }>();

    for (const entry of monthDataRaw as MonthSummaryRow[]) {
      const pushSector = (
        setorRaw: string,
        programados: number,
        realizados: number,
        programadosPecas: number,
        realizadosPecas: number,
      ) => {
        const setor = resolveMonthlySector(setorRaw);
        if (!setor) return;

        const sectorCurrent = bySector.get(setor) ?? {
          programados: 0,
          realizados: 0,
          programadosPecas: 0,
          realizadosPecas: 0,
        };
        sectorCurrent.programados += programados;
        sectorCurrent.realizados += realizados;
        sectorCurrent.programadosPecas += programadosPecas;
        sectorCurrent.realizadosPecas += realizadosPecas;
        bySector.set(setor, sectorCurrent);
      };

      const pushFrente = (
        frenteRaw: string,
        programados: number,
        realizados: number,
        programadosPecas: number,
        realizadosPecas: number,
      ) => {
        const mapped = mapSnapshotFrente(frenteRaw);
        if (!mapped) return;
        const key = `${mapped.setor}:${frenteKey(mapped.frente)}`;
        const current = byFrente.get(key) ?? {
          setor: mapped.setor,
          frente: mapped.frente,
          programados: 0,
          realizados: 0,
          programadosPecas: 0,
          realizadosPecas: 0,
        };
        current.programados += programados;
        current.realizados += realizados;
        current.programadosPecas += programadosPecas;
        current.realizadosPecas += realizadosPecas;
        byFrente.set(key, current);
      };

      // Case 2: row has payload with setor details.
      const payload = entry.payload;
      const payloadSetores: unknown[] =
        payload && typeof payload === "object" && !Array.isArray(payload)
          ? (payload as Record<string, unknown>).setores as unknown[] ?? []
          : Array.isArray(payload)
            ? payload
            : [];

      for (const item of payloadSetores) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const setorRaw = readString(record, ["setor", "sector", "frente", "nome_setor"]);
        if (!setorRaw) continue;
        pushSector(
          setorRaw,
          readNumber(record, ["total_programado", "programado", "programados"]),
          readNumber(record, ["total_realizado", "realizado", "realizados"]),
          readNumber(record, ["total_programado_pecas", "q_programado", "qtd_programada", "programado_pecas"]),
          readNumber(record, ["total_realizado_pecas", "q_realizado", "qtd_realizada", "realizado_pecas"]),
        );
        pushFrente(
          setorRaw,
          readNumber(record, ["total_programado", "programado", "programados"]),
          readNumber(record, ["total_realizado", "realizado", "realizados"]),
          readNumber(record, ["total_programado_pecas", "q_programado", "qtd_programada", "programado_pecas"]),
          readNumber(record, ["total_realizado_pecas", "q_realizado", "qtd_realizada", "realizado_pecas"]),
        );
      }

      // Fallback: row already contains sector columns.
      // Only use direct columns when payload.setores is absent, avoiding double counting.
      if (payloadSetores.length === 0) {
        const directSetor = readString(entry, ["setor", "sector", "frente", "nome_setor"]);
        if (directSetor) {
          pushSector(
            directSetor,
            readNumber(entry, ["total_programado", "programado", "programados"]),
            readNumber(entry, ["total_realizado", "realizado", "realizados"]),
            readNumber(entry, ["total_programado_pecas", "q_programado", "qtd_programada", "programado_pecas"]),
            readNumber(entry, ["total_realizado_pecas", "q_realizado", "qtd_realizada", "realizado_pecas"]),
          );
          pushFrente(
            directSetor,
            readNumber(entry, ["total_programado", "programado", "programados"]),
            readNumber(entry, ["total_realizado", "realizado", "realizados"]),
            readNumber(entry, ["total_programado_pecas", "q_programado", "qtd_programada", "programado_pecas"]),
            readNumber(entry, ["total_realizado_pecas", "q_realizado", "qtd_realizada", "realizado_pecas"]),
          );
        }
      }

      // Payload mensal atual: { dias: [...] } com linhas repetidas por setor.
      const payloadDias: unknown[] =
        payload && typeof payload === "object" && !Array.isArray(payload)
          ? ((payload as Record<string, unknown>).dias as unknown[] ?? [])
          : [];
      const payloadSemanas: unknown[] =
        payload && typeof payload === "object" && !Array.isArray(payload)
          ? (((payload as Record<string, unknown>).semanas as unknown[] | undefined) ??
            ((payload as Record<string, unknown>).weeks as unknown[] | undefined) ??
            [])
          : [];

      for (const item of payloadDias) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const dia = readString(record, ["dia", "data", "date"]);
        if (!dia) continue;
        const programados = readNumber(record, ["total_programado", "programado", "programados"]);
        const realizados = readNumber(record, ["total_realizado", "realizado", "realizados"]);
        const programadosPecas = readNumber(record, ["total_programado_pecas", "q_programado", "qtd_programada", "programado_pecas"]);
        const realizadosPecas = readNumber(record, ["total_realizado_pecas", "q_realizado", "qtd_realizada", "realizado_pecas"]);
        const setorRaw = readString(record, ["setor", "sector", "frente", "nome_setor"]);
        const finalizedAtRaw = readString(record, ["finalized_at", "updated_at", "created_at"]);
        const finalizedAtMs = finalizedAtRaw ? new Date(finalizedAtRaw).getTime() : 0;

        // Quando payload.setores nao existe, usamos payload.dias para compor setores/pecas.
        if (payloadSetores.length === 0 && setorRaw) {
          pushSector(setorRaw, programados, realizados, programadosPecas, realizadosPecas);
          pushFrente(setorRaw, programados, realizados, programadosPecas, realizadosPecas);
        }

        const daySectorKey = `${dia}:${resolveMonthlySector(setorRaw) ?? "__all__"}`;
        const current = byDaySector.get(daySectorKey);
        if (!current || finalizedAtMs >= current.updatedAt) {
          byDaySector.set(daySectorKey, { dia, programados, realizados, updatedAt: finalizedAtMs });
        }
      }

      for (const item of payloadSemanas) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const weekStartRaw =
          readString(record, ["week_start", "semana_inicio", "inicio", "start"]) ||
          readString(record, ["week", "semana"]);
        const parsedWeekStart = parseDateMaybe(weekStartRaw);
        if (!parsedWeekStart) continue;

        const current = byWeekFromPayload.get(parsedWeekStart) ?? {
          programados: 0,
          realizados: 0,
          programadosPecas: 0,
          realizadosPecas: 0,
        };
        current.programados += readNumber(record, ["total_programado", "programado", "programados"]);
        current.realizados += readNumber(record, ["total_realizado", "realizado", "realizados"]);
        current.programadosPecas += readNumber(record, [
          "total_programado_pecas",
          "q_programado",
          "qtd_programada",
          "programado_pecas",
        ]);
        current.realizadosPecas += readNumber(record, [
          "total_realizado_pecas",
          "q_realizado",
          "qtd_realizada",
          "realizado_pecas",
        ]);
        byWeekFromPayload.set(parsedWeekStart, current);
      }
    }

    preferredSectors = Array.from(bySector.entries()).map(([setor, value]) => ({
      setor,
      title: sectorConfigs.find((entry) => entry.key === setor)?.title ?? setor,
      programados: value.programados,
      realizados: value.realizados,
      programadosPecas: value.programadosPecas,
      realizadosPecas: value.realizadosPecas,
      percentual: percent(value.programados, value.realizados),
    }));

    preferredFrentes = Array.from(byFrente.values());

    if (byDaySector.size > 0) {
      const byDay = new Map<string, { programados: number; realizados: number }>();
      for (const value of byDaySector.values()) {
        const current = byDay.get(value.dia) ?? { programados: 0, realizados: 0 };
        current.programados += value.programados;
        current.realizados += value.realizados;
        byDay.set(value.dia, current);
      }

      const byWeekFromDays = new Map<string, { programados: number; realizados: number }>();
      for (const [dia, value] of byDay.entries()) {
        const weekStart = toISODate(getWeekRange(new Date(`${dia}T00:00:00`)).start);
        const current = byWeekFromDays.get(weekStart) ?? { programados: 0, realizados: 0 };
        current.programados += value.programados;
        current.realizados += value.realizados;
        byWeekFromDays.set(weekStart, current);
      }

      preferredWeeks = Array.from(byWeekFromDays.entries())
        .map(([weekStart, value]) => ({
          weekStart,
          weekLabel: formatWeekShortLabel(weekStart),
          programados: value.programados,
          realizados: value.realizados,
          programadosPecas: 0,
          realizadosPecas: 0,
          percentual: percent(value.programados, value.realizados),
        }))
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
    }

    if (preferredWeeks.length === 0 && byWeekFromPayload.size > 0) {
      preferredWeeks = Array.from(byWeekFromPayload.entries())
        .map(([weekStart, value]) => ({
          weekStart,
          weekLabel: formatWeekShortLabel(weekStart),
          programados: value.programados,
          realizados: value.realizados,
          programadosPecas: value.programadosPecas,
          realizadosPecas: value.realizadosPecas,
          percentual: percent(value.programados, value.realizados),
        }))
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
    }

    if (hasSupabaseConfig && supabaseClient) {
      for (const schemaName of REPORT_SCHEMA_CANDIDATES) {
        const queryRef = tableRef(schemaName, WEEK_SUMMARY_TABLE);
        if (!queryRef) continue;
        const { data, error } = await queryRef
          .select("week_start, total_programado, total_realizado, total_programado_pecas, total_realizado_pecas")
          .lte("week_start", monthEnd)
          .gte("week_end", monthStart)
          .order("week_start", { ascending: true });

        if (!error && data && data.length > 0) {
          preferredWeeks = (data as WeekSummaryRow[]).map((entry) => {
            const programados = Number(entry.total_programado) || 0;
            const realizados = Number(entry.total_realizado) || 0;
            return {
              weekStart: String(entry.week_start),
              weekLabel: formatWeekShortLabel(String(entry.week_start)),
              programados,
              realizados,
              programadosPecas: Number(entry.total_programado_pecas) || 0,
              realizadosPecas: Number(entry.total_realizado_pecas) || 0,
              percentual: percent(programados, realizados),
            };
          });
          break;
        }
      }
    }

    return { weeks: preferredWeeks, sectors: preferredSectors, frentes: preferredFrentes };
  }

  return { weeks: [], sectors: [], frentes: [] };
};
