"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { formatWeekRangeLabel, formatWeekTitle } from "@/lib/date";
import { WeekRange } from "@/types/dashboard";

type WeekNavigatorProps = {
  range: WeekRange;
  onPrev: () => void;
  onNext: () => void;
};

export const WeekNavigator = ({ range, onPrev, onNext }: WeekNavigatorProps) => (
  <header className="week-header">
    <button type="button" className="nav-button" onClick={onPrev} aria-label="Semana anterior">
      <ArrowLeft size={30} strokeWidth={2.2} />
    </button>

    <div>
      <h1>{formatWeekTitle(range)}</h1>
      <p>{formatWeekRangeLabel(range)}</p>
    </div>

    <button type="button" className="nav-button" onClick={onNext} aria-label="Proxima semana">
      <ArrowRight size={30} strokeWidth={2.2} />
    </button>
  </header>
);
