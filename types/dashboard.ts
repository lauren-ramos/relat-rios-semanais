export type SectorKey = "pcp" | "logistica" | "obras";

export type WeekMetric = {
  setor: SectorKey;
  frente: string;
  programados: number; // volume
  realizados: number; // volume
  programadosPecas: number;
  realizadosPecas: number;
};

export type SectorConfig = {
  key: SectorKey;
  title: string;
  siteUrl: string;
  frentes: string[];
};

export type WeekRange = {
  start: Date;
  end: Date;
};

export type MonthRange = {
  start: Date;
  end: Date;
};

export type PersistedMetricRow = {
  id?: string;
  week_start: string;
  week_end: string;
  month_label: string;
  setor: SectorKey;
  frente: string;
  programados: number;
  realizados: number;
  programadosPecas?: number;
  realizadosPecas?: number;
};

export type WeekSnapshotRow = PersistedMetricRow & {
  percentual: number;
  source_table?: string;
};

export type MonthlyWeekSummary = {
  weekStart: string;
  weekLabel: string;
  programados: number;
  realizados: number;
  programadosPecas: number;
  realizadosPecas: number;
  percentual: number;
};

export type MonthlySectorSummary = {
  setor: SectorKey;
  title: string;
  programados: number;
  realizados: number;
  programadosPecas: number;
  realizadosPecas: number;
  percentual: number;
};

export type MonthlyFrenteSummary = {
  setor: SectorKey;
  frente: string;
  programados: number;
  realizados: number;
  programadosPecas: number;
  realizadosPecas: number;
};

export type MonthlyInsights = {
  melhorSemana: MonthlyWeekSummary | null;
  piorSemana: MonthlyWeekSummary | null;
  setorDestaque: MonthlySectorSummary | null;
  setoresSemRealizacao: string[];
};
