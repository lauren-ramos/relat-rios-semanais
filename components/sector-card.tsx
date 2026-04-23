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
import { SectorConfig, WeekMetric } from "@/types/dashboard";

type SectorCardProps = {
  config: SectorConfig;
  rows: WeekMetric[];
};

export const SectorCard = ({ config, rows }: SectorCardProps) => {
  const totalProgramados = rows.reduce((acc, row) => acc + row.programados, 0);
  const totalRealizados = rows.reduce((acc, row) => acc + row.realizados, 0);
  const totalProgramadosPecas = rows.reduce((acc, row) => acc + row.programadosPecas, 0);
  const totalRealizadosPecas = rows.reduce((acc, row) => acc + row.realizadosPecas, 0);

  const chartData = rows.map((row) => ({
    frente: row.frente,
    programadas: Math.max(0, row.programados),
    realizadas: Math.max(0, row.realizados),
    programadasPecas: row.programadosPecas,
    realizadasPecas: row.realizadosPecas,
  }));

  return (
    <a className="sector-card sector-card-link" href={config.siteUrl} target="_blank" rel="noreferrer">
      <h2 className="sector-title">{config.title}</h2>

      <div className="chart-shell">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 4 }} barCategoryGap={18} barGap={4}>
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
            <Bar dataKey="programadas" fill="#4f7de0" radius={[8, 8, 0, 0]} name="Programadas" barSize={16} />
            <Bar dataKey="realizadas" fill="#9b82d9" radius={[8, 8, 0, 0]} name="Realizadas" barSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="totals-grid">
        <div>
          <span>Total Programado</span>
          <strong>{`${totalProgramados.toFixed(1)} m³ | ${totalProgramadosPecas} pç`}</strong>
        </div>
        <div>
          <span>Total Realizado</span>
          <strong>{`${totalRealizados.toFixed(1)} m³ | ${totalRealizadosPecas} pç`}</strong>
        </div>
      </div>
    </a>
  );
};
