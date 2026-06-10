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
import { SectorConfig, WeekMetric } from "@/types/dashboard";

type SectorCardProps = {
  config: SectorConfig;
  rows: WeekMetric[];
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

const percentTone = (percent: number, hasProgram: boolean): string => {
  if (!hasProgram) return "is-neutral";
  if (percent >= 90) return "is-good";
  if (percent >= 70) return "is-warn";
  return "is-bad";
};

export const SectorCard = ({ config, rows }: SectorCardProps) => {
  const totalProgramados = rows.reduce((acc, row) => acc + row.programados, 0);
  const totalRealizados = rows.reduce((acc, row) => acc + row.realizados, 0);
  const totalProgramadosPecas = rows.reduce((acc, row) => acc + row.programadosPecas, 0);
  const totalRealizadosPecas = rows.reduce((acc, row) => acc + row.realizadosPecas, 0);
  const percent = totalProgramados > 0 ? Math.round((totalRealizados / totalProgramados) * 100) : 0;
  const tone = percentTone(percent, totalProgramados > 0);

  const chartData = rows.map((row) => {
    return {
      frente: row.frente,
      programadas: Math.max(0, row.programados),
      realizadas: Math.max(0, row.realizados),
      programadasPecas: row.programadosPecas,
      realizadasPecas: row.realizadosPecas,
    };
  });

  return (
    <a className="sector-card sector-card-link" href={config.siteUrl} target="_blank" rel="noreferrer">
      <div className="sector-card-head">
        <h2 className="sector-title">{config.title}</h2>
        <span className={`percent-pill ${tone}`}>{`${percent}%`}</span>
      </div>

      <div className="chart-legend">
        <span className="legend-chip legend-programado">Programado</span>
        <span className="legend-chip legend-realizado">Realizado</span>
      </div>

      <div className="chart-shell">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 4 }} barCategoryGap={18} barGap={4}>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#d9dbe2" />
            <XAxis dataKey="frente" tick={{ fill: "#3e4755", fontSize: 12 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
            <YAxis tick={{ fill: "#3e4755", fontSize: 12 }} axisLine={{ stroke: "#d0d3da" }} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="programadas" fill={BAR_COLORS.programado} radius={[8, 8, 0, 0]} barSize={16} name="Programadas" />
            <Bar dataKey="realizadas" fill={BAR_COLORS.realizado} radius={[8, 8, 0, 0]} barSize={16} name="Realizadas" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="totals-grid">
        <div className="totals-grid-item">
          <span>Total Programado</span>
          <strong>{`${totalProgramados.toFixed(1)} m³ | ${totalProgramadosPecas} pç`}</strong>
        </div>
        <div className="totals-grid-item">
          <span>Total Realizado</span>
          <strong>{`${totalRealizados.toFixed(1)} m³ | ${totalRealizadosPecas} pç`}</strong>
        </div>
      </div>
    </a>
  );
};
