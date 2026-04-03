import { endOfDay, startOfDay, startOfWeekMonday } from "@/lib/admin-weekly";

export type GrowthWindowPair = {
  current: { since: Date; until: Date };
  previous: { since: Date; until: Date };
  /** Texto corto para encabezados / title */
  columnTitle: string;
  /** Rango legible de la comparación (período actual vs anterior) */
  rangeHint: string;
};

/** Última semana lun–dom completa ya cerrada vs la semana anterior. */
export function weekOverWeekWindows(now = new Date()): GrowthWindowPair {
  const currentWeekStart = startOfWeekMonday(now);
  const lastCompleteWeekStart = new Date(currentWeekStart);
  lastCompleteWeekStart.setDate(lastCompleteWeekStart.getDate() - 7);
  const lastCompleteWeekEnd = new Date(lastCompleteWeekStart);
  lastCompleteWeekEnd.setDate(lastCompleteWeekEnd.getDate() + 6);

  const priorWeekStart = new Date(lastCompleteWeekStart);
  priorWeekStart.setDate(priorWeekStart.getDate() - 7);
  const priorWeekEnd = new Date(priorWeekStart);
  priorWeekEnd.setDate(priorWeekEnd.getDate() + 6);

  const sinceC = startOfDay(lastCompleteWeekStart);
  const untilC = endOfDay(lastCompleteWeekEnd);
  const sinceP = startOfDay(priorWeekStart);
  const untilP = endOfDay(priorWeekEnd);

  const fmt = (a: Date, b: Date) =>
    `${a.toLocaleDateString("es-AR", { day: "numeric", month: "short" })} – ${b.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "2-digit" })}`;

  return {
    current: { since: sinceC, until: untilC },
    previous: { since: sinceP, until: untilP },
    columnTitle: "Semana",
    rangeHint: `${fmt(sinceC, untilC)} vs ${fmt(sinceP, untilP)}`,
  };
}

/** Último mes calendario completo vs el mes anterior. */
export function monthOverMonthWindows(now = new Date()): GrowthWindowPair {
  const y = now.getFullYear();
  const m = now.getMonth();

  const lastMonthStart = new Date(y, m - 1, 1);
  const lastMonthEnd = new Date(y, m, 0);

  const prevMonthStart = new Date(y, m - 2, 1);
  const prevMonthEnd = new Date(y, m - 1, 0);

  const sinceC = startOfDay(lastMonthStart);
  const untilC = endOfDay(lastMonthEnd);
  const sinceP = startOfDay(prevMonthStart);
  const untilP = endOfDay(prevMonthEnd);

  const monthName = (d: Date) => d.toLocaleDateString("es-AR", { month: "long", year: "numeric" });

  return {
    current: { since: sinceC, until: untilC },
    previous: { since: sinceP, until: untilP },
    columnTitle: "Mes",
    rangeHint: `${monthName(lastMonthStart)} vs ${monthName(prevMonthStart)}`,
  };
}

/** Año calendario completo anterior vs el año anterior (ej. 2025 vs 2024 en 2026). */
export function yearOverYearWindows(now = new Date()): GrowthWindowPair {
  const y = now.getFullYear();
  const lastYear = y - 1;
  const priorYear = y - 2;

  const sinceC = startOfDay(new Date(lastYear, 0, 1));
  const untilC = endOfDay(new Date(lastYear, 11, 31));
  const sinceP = startOfDay(new Date(priorYear, 0, 1));
  const untilP = endOfDay(new Date(priorYear, 11, 31));

  return {
    current: { since: sinceC, until: untilC },
    previous: { since: sinceP, until: untilP },
    columnTitle: "Año",
    rangeHint: `${lastYear} vs ${priorYear}`,
  };
}

export type DeltaDisplay = {
  label: string;
  tone: "neutral" | "up" | "down" | "flat";
};

/**
 * Etiqueta para UI: porcentaje con signo, o "Nuevo" / "—".
 */
export function deltaPct(current: number, previous: number): DeltaDisplay {
  if (current === 0 && previous === 0) return { label: "—", tone: "neutral" };
  if (previous === 0 && current > 0) return { label: "Nuevo", tone: "up" };
  if (previous === 0) return { label: "—", tone: "neutral" };
  const raw = ((current - previous) / previous) * 100;
  const rounded = Math.round(raw * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  const label = `${sign}${rounded}%`;
  if (rounded === 0) return { label: "0%", tone: "flat" };
  if (rounded > 0) return { label, tone: "up" };
  return { label, tone: "down" };
}
