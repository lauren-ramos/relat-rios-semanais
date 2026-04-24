"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { sectorConfigs } from "@/lib/default-data";
import {
  MonthlyFrenteSummary,
  MonthlyInsights,
  MonthlySectorSummary,
  MonthlyWeekSummary,
  SectorKey,
} from "@/types/dashboard";

type MonthlyDashboardProps = {
  weeks: MonthlyWeekSummary[];
  sectors: MonthlySectorSummary[];
  frentes: MonthlyFrenteSummary[];
  insights: MonthlyInsights;
  monthLabel: string;
};

const BAR_COLORS = {
  programado: "#f2b84b",
  realizado: "#3f7cff",
};

const formatNumber = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const unitByFrente = (frente?: string): string => (/arma/i.test(frente ?? "") ? "kg" : "m³");

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: { programadas: number; realizadas: number; programadasPecas: number; realizadasPecas: number } }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  const unit = unitByFrente(label);

  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span>{`Programado: ${formatNumber(data.programadas)} ${unit} | ${data.programadasPecas} pç`}</span>
      <span>{`Realizado: ${formatNumber(data.realizadas)} ${unit} | ${data.realizadasPecas} pç`}</span>
    </div>
  );
};

const toMonthTitle = (monthLabel: string): string => {
  const [month] = monthLabel.split(" ");
  if (!month) return "Mês";
  return month.charAt(0).toUpperCase() + month.slice(1);
};

const buildSectorFrentes = (setor: SectorKey, frentes: MonthlyFrenteSummary[]) => {
  const fromDb = frentes.filter((item) => item.setor === setor);
  const config = sectorConfigs.find((entry) => entry.key === setor);
  if (!config) return fromDb;

  return config.frentes.map((frente) => {
    const found = fromDb.find((item) => item.frente.toLowerCase() === frente.toLowerCase());
    return (
      found ?? {
        setor,
        frente,
        programados: 0,
        realizados: 0,
        programadosPecas: 0,
        realizadosPecas: 0,
      }
    );
  });
};

export const MonthlyDashboard = ({ weeks, sectors, frentes, insights, monthLabel }: MonthlyDashboardProps) => {
  const bySector = new Map<SectorKey, MonthlySectorSummary>();
  for (const sector of sectors) bySector.set(sector.setor, sector);
  const setorDestaqueLabel =
    insights.setorDestaque?.setor === "obras"
      ? "Montagem"
      : (insights.setorDestaque?.title ?? "-");

  return (
    <section className="monthly-card">
      <header className="monthly-header">
        <h2>{`Relatório mensal | ${toMonthTitle(monthLabel)}`}</h2>
      </header>

      {sectors.length === 0 && weeks.length === 0 ? (
        <p className="monthly-empty">Sem dados mensais no banco para o período selecionado.</p>
      ) : (
        <>
          <div className="monthly-insights-compact">
            <span>{`Melhor semana: ${insights.melhorSemana?.weekLabel ?? "-"}`}</span>
            <span>{`Pior semana: ${insights.piorSemana?.weekLabel ?? "-"}`}</span>
            <span>{`Setor destaque: ${setorDestaqueLabel}`}</span>
          </div>

          <div className="monthly-panels">
            {sectorConfigs.map((config) => {
              const monthly = bySector.get(config.key) ?? {
                setor: config.key,
                title: config.title,
                programados: 0,
                realizados: 0,
                programadosPecas: 0,
                realizadosPecas: 0,
                percentual: 0,
              };

              const chartData = buildSectorFrentes(config.key, frentes).map((item) => {
                return {
                  frente: item.frente,
                  programadas: Math.max(0, item.programados),
                  realizadas: Math.max(0, item.realizados),
                  programadasPecas: item.programadosPecas,
                  realizadasPecas: item.realizadosPecas,
                };
              });

              return (
                <article className="monthly-panel-item" key={config.key}>
                  <div className="monthly-panel-top">
                    <h3>{config.title}</h3>
                    <span>{`${formatNumber(monthly.programados)} m³ / ${formatNumber(monthly.realizados)} m³`}</span>
                  </div>
                  <div className="monthly-mini-chart">
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={chartData} margin={{ top: 8, right: 10, left: -14, bottom: 2 }} barCategoryGap={16} barGap={4}>
                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#d9dbe2" />
                        <XAxis dataKey="frente" tick={{ fill: "#3e4755", fontSize: 11 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
                        <YAxis tick={{ fill: "#3e4755", fontSize: 11 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
                        <Tooltip content={<ChartTooltip />} />

                        <Bar dataKey="programadas" fill={BAR_COLORS.programado} radius={[8, 8, 0, 0]} barSize={14} name="Programadas" />
                        <Bar dataKey="realizadas" fill={BAR_COLORS.realizado} radius={[8, 8, 0, 0]} barSize={14} name="Realizadas" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="totals-grid monthly-totals-grid">
                    <div className="totals-grid-item">
                      <span>Programado</span>
                      <strong>{`${formatNumber(monthly.programados)} m³ | ${monthly.programadosPecas} pç`}</strong>
                    </div>
                    <div className="totals-grid-item">
                      <span>Realizado</span>
                      <strong>{`${formatNumber(monthly.realizados)} m³ | ${monthly.realizadosPecas} pç`}</strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
