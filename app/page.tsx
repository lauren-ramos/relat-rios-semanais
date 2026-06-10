"use client";

import { useEffect, useMemo, useState } from "react";
import { MonthlyDashboard } from "@/components/monthly-dashboard";
import { SectorCard } from "@/components/sector-card";
import { WeekNavigator } from "@/components/week-navigator";
import { buildInitialMetrics, sectorConfigs } from "@/lib/default-data";
import { getMonthRange, getWeekRange, shiftWeek, toISODate } from "@/lib/date";
import { loadMetricsForWeek, loadMonthlySummary } from "@/lib/storage";
import { hasSupabaseConfig } from "@/lib/supabase";
import { MonthlyFrenteSummary, MonthlySectorSummary, MonthlyWeekSummary, WeekMetric } from "@/types/dashboard";

const buildRowsForSetor = (metrics: WeekMetric[], setor: WeekMetric["setor"]) =>
  metrics.filter((row) => row.setor === setor);

const getPercent = (programados: number, realizados: number): number => {
  if (programados <= 0) return 0;
  return Math.round((realizados / programados) * 100);
};

const getWeekPercent = (week: MonthlyWeekSummary): number =>
  getPercent(Number(week.programados) || 0, Number(week.realizados) || 0);

const getSectorPercentForHighlight = (programados: number, realizados: number): number => {
  if (programados <= 0) return realizados > 0 ? 100 : 0;
  return Math.round((realizados / programados) * 100);
};

export default function HomePage() {
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [metrics, setMetrics] = useState<WeekMetric[]>(buildInitialMetrics());
  const [monthlyWeeks, setMonthlyWeeks] = useState<MonthlyWeekSummary[]>([]);
  const [monthlySectors, setMonthlySectors] = useState<MonthlySectorSummary[]>([]);
  const [monthlyFrentes, setMonthlyFrentes] = useState<MonthlyFrenteSummary[]>([]);
  const [status, setStatus] = useState<string>("");

  const weekRange = useMemo(() => getWeekRange(anchorDate), [anchorDate]);
  const monthRange = useMemo(() => getMonthRange(anchorDate), [anchorDate]);

  const weekStart = toISODate(weekRange.start);
  const weekEnd = toISODate(weekRange.end);
  const monthStart = toISODate(monthRange.start);
  const monthEnd = toISODate(monthRange.end);

  const monthLabel = weekRange.start.toLocaleString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  const weekStartDisplay = weekRange.start.toLocaleDateString("pt-BR");

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      try {
        if (!hasSupabaseConfig) {
          
        } else {
          setStatus("Atualizando snapshot semanal automatico...");
        }

        const baseRows = buildInitialMetrics();
        const loaded = await loadMetricsForWeek(weekStart, weekEnd, monthLabel, baseRows);
        const monthly = await loadMonthlySummary(monthStart, monthEnd);

        if (mounted) {
          setMetrics(loaded);
          setMonthlyWeeks(monthly.weeks);
          setMonthlySectors(monthly.sectors);
          setMonthlyFrentes(monthly.frentes);
          const loadedProgramado = loaded.reduce((acc, row) => acc + row.programados, 0);
          const loadedRealizado = loaded.reduce((acc, row) => acc + row.realizados, 0);
          
        }
      } catch (error) {
        if (mounted) {
          setStatus(
            `Falha ao sincronizar semana ${weekStartDisplay}: ${
              error instanceof Error ? error.message : "erro desconhecido"
            }`,
          );
        }
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, [weekStart, weekEnd, weekStartDisplay, monthLabel, monthStart, monthEnd]);

  const totalProgramados = metrics.reduce((acc, row) => acc + row.programados, 0);
  const totalRealizados = metrics.reduce((acc, row) => acc + row.realizados, 0);
  const totalProgramadosPecas = metrics.reduce((acc, row) => acc + row.programadosPecas, 0);
  const totalRealizadosPecas = metrics.reduce((acc, row) => acc + row.realizadosPecas, 0);
  const totalPercent = getPercent(totalProgramados, totalRealizados);

  const insights = useMemo(() => {
    const validWeeks = monthlyWeeks.filter((week) => week.programados > 0);
    const weeksBase = validWeeks.length > 0 ? validWeeks : monthlyWeeks;

    const melhorSemana = weeksBase.reduce<MonthlyWeekSummary | null>((best, current) => {
      if (!best) return current;
      const bestPercent = getWeekPercent(best);
      const currentPercent = getWeekPercent(current);
      if (currentPercent > bestPercent) return current;
      if (currentPercent < bestPercent) return best;
      if ((Number(current.realizados) || 0) > (Number(best.realizados) || 0)) return current;
      if ((Number(current.realizados) || 0) < (Number(best.realizados) || 0)) return best;
      return current.weekStart < best.weekStart ? current : best;
    }, null);

    const piorSemana = weeksBase.reduce<MonthlyWeekSummary | null>((worst, current) => {
      if (!worst) return current;
      const worstPercent = getWeekPercent(worst);
      const currentPercent = getWeekPercent(current);
      if (currentPercent < worstPercent) return current;
      if (currentPercent > worstPercent) return worst;
      if ((Number(current.realizados) || 0) < (Number(worst.realizados) || 0)) return current;
      if ((Number(current.realizados) || 0) > (Number(worst.realizados) || 0)) return worst;
      return current.weekStart < worst.weekStart ? current : worst;
    }, null);

    const setorDestaque =
      monthlySectors.length > 0
        ? [...monthlySectors].sort((a, b) => {
            const percentA = getSectorPercentForHighlight(Number(a.programados) || 0, Number(a.realizados) || 0);
            const percentB = getSectorPercentForHighlight(Number(b.programados) || 0, Number(b.realizados) || 0);
            if (percentB !== percentA) return percentB - percentA;
            return (Number(b.realizados) || 0) - (Number(a.realizados) || 0);
          })[0]
        : null;

    const setoresSemRealizacao = monthlySectors
      .filter((sector) => sector.programados > 0 && sector.realizados === 0)
      .map((sector) => sector.title);

    return {
      melhorSemana,
      piorSemana,
      setorDestaque,
      setoresSemRealizacao,
    };
  }, [monthlyWeeks, monthlySectors]);

  return (
    <main className="container">
      <section className="topbar">
        <div className="topbar-brand">
          <span className="brand-kicker">Painel Executivo</span>
          <strong>War Room</strong>
        </div>
        <WeekNavigator
          range={weekRange}
          onPrev={() => setAnchorDate((date) => shiftWeek(date, -1))}
          onNext={() => setAnchorDate((date) => shiftWeek(date, 1))}
        />
      </section>

      <section className="dashboard-layout">
        <aside className="summary-panel">
          <header>
            <h1>Resumo semanal</h1>
            <p>War room semanal</p>
          </header>

          <article className="summary-item">
            <h2>Programado</h2>
            <strong>{`${totalProgramados.toFixed(1)} m³ | ${totalProgramadosPecas} pç`}</strong>
          </article>

          <article className="summary-item">
            <h2>Realizado</h2>
            <strong>{`${totalRealizados.toFixed(1)} m³ | ${totalRealizadosPecas} pç`}</strong>
          </article>

          <article className="summary-item summary-item-percent">
            <h2>Percentual Geral</h2>
            <strong>{`${totalPercent}%`}</strong>
            <div className="progress-track" role="presentation">
              <div
                className={`progress-fill ${
                  totalProgramados <= 0
                    ? "is-neutral"
                    : totalPercent >= 90
                      ? "is-good"
                      : totalPercent >= 70
                        ? "is-warn"
                        : "is-bad"
                }`}
                style={{ width: `${Math.min(100, Math.max(0, totalPercent))}%` }}
              />
            </div>
          </article>

          <p className="status">{status}</p>
        </aside>

        <div className="main-panel">
          <section className="sector-grid">
            {sectorConfigs.map((config) => (
              <SectorCard key={config.key} config={config} rows={buildRowsForSetor(metrics, config.key)} />
            ))}
          </section>

          <MonthlyDashboard
            weeks={monthlyWeeks}
            sectors={monthlySectors}
            frentes={monthlyFrentes}
            insights={insights}
            monthLabel={monthLabel}
          />
        </div>
      </section>
    </main>
  );
}
