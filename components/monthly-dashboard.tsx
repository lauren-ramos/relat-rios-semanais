"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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

  const setorDestaque =
    sectors.length > 0
      ? [...sectors].sort((a, b) => {
          if (b.percentual !== a.percentual) return b.percentual - a.percentual;
          return b.realizados - a.realizados;
        })[0]
      : null;

  return (
    <section className="monthly-card">
      <header className="monthly-header">
        <h2>{`Relatório de ${toMonthTitle(monthLabel)}`}</h2>
      </header>

      {sectors.length === 0 ? (
        <p className="monthly-empty">Sem dados mensais no banco para o período selecionado.</p>
      ) : (
        <>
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

              const chartData = buildSectorFrentes(config.key, frentes).map((item) => ({
                frente: item.frente,
                programadas: Math.max(0, item.programados),
                realizadas: Math.max(0, item.realizados),
                programadasPecas: item.programadosPecas,
                realizadasPecas: item.realizadosPecas,
              }));

              return (
                <article className="monthly-panel-item" key={config.key}>
                  <h3>{config.title}</h3>
                  <div className="monthly-mini-chart">
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 2 }} barCategoryGap={14} barGap={4}>
                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#d9dbe2" />
                        <XAxis dataKey="frente" tick={{ fill: "#3e4755", fontSize: 12 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
                        <YAxis tick={{ fill: "#3e4755", fontSize: 12 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
                        <Tooltip
                          formatter={(value, name, item) => {
                            const pecasKey = name === "Programadas" ? "programadasPecas" : "realizadasPecas";
                            const pecas = Number(item.payload?.[pecasKey] ?? 0);
                            return [`${Number(value).toFixed(1)} m³ | ${pecas} pç`, name];
                          }}
                        />
                        <Legend iconType="circle" />
                        <Bar dataKey="programadas" fill="#4f7de0" radius={[8, 8, 0, 0]} name="Programadas" barSize={14} />
                        <Bar dataKey="realizadas" fill="#9b82d9" radius={[8, 8, 0, 0]} name="Realizadas" barSize={14} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="totals-grid monthly-totals-grid">
                    <div>
                      <span>Total Programado</span>
                      <strong>{`${monthly.programados.toFixed(1)} m³ | ${monthly.programadosPecas} pç`}</strong>
                    </div>
                    <div>
                      <span>Total Realizado</span>
                      <strong>{`${monthly.realizados.toFixed(1)} m³ | ${monthly.realizadosPecas} pç`}</strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="monthly-insights-compact">
            <span>{`Melhor semana: ${insights.melhorSemana?.weekLabel ?? "-"}`}</span>
            <span>{`Pior semana: ${insights.piorSemana?.weekLabel ?? "-"}`}</span>
            <span>{`Setor destaque: ${setorDestaque?.title ?? "-"}`}</span>
          </div>
        </>
      )}
    </section>
  );
};
