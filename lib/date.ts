import { MonthRange, WeekRange } from "@/types/dashboard";

const DAY_MS = 24 * 60 * 60 * 1000;

export const getWeekRange = (baseDate: Date): WeekRange => {
  const current = new Date(baseDate);
  const day = current.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const start = new Date(current);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + mondayOffset);

  const end = new Date(start.getTime() + 6 * DAY_MS);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

export const getMonthRange = (baseDate: Date): MonthRange => {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  start.setHours(0, 0, 0, 0);

  const end = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

export const shiftWeek = (date: Date, amount: number): Date => {
  const next = new Date(date);
  next.setDate(next.getDate() + amount * 7);
  return next;
};

const pad = (value: number) => String(value).padStart(2, "0");

export const toISODate = (value: Date): string =>
  `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;

export const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / DAY_MS) + 1) / 7);
};

export const formatWeekTitle = (range: WeekRange): string => {
  const weekNumber = getWeekNumber(range.start);
  const monthLabel = range.start.toLocaleString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return `Semana ${weekNumber} - ${monthLabel}`;
};

export const formatWeekRangeLabel = (range: WeekRange): string => {
  const start = range.start.toLocaleDateString("pt-BR");
  const end = range.end.toLocaleDateString("pt-BR");
  return `${start} a ${end}`;
};

export const formatWeekShortLabel = (weekStartISO: string): string => {
  const value = new Date(`${weekStartISO}T00:00:00`);
  const weekNumber = getWeekNumber(value);
  return `S${weekNumber}`;
};
