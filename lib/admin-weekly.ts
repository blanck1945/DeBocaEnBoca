/** Lunes 00:00 local de la semana que contiene `d`. */
export function startOfWeekMonday(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  return x;
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

/** Últimos `n` lunes (incluye la semana actual). */
export function lastNWeekStarts(n: number): Date[] {
  const monday = startOfWeekMonday(new Date());
  const weeks: Date[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const w = new Date(monday);
    w.setDate(w.getDate() - i * 7);
    weeks.push(w);
  }
  return weeks;
}

/** Primer día de cada uno de los últimos `n` meses calendario. */
export function lastNMonthStarts(n: number): Date[] {
  const out: Date[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    d.setHours(0, 0, 0, 0);
    out.push(d);
  }
  return out;
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

/** Años calendario: los últimos `n` hasta el año actual. */
export function lastNYears(n: number): number[] {
  const y = new Date().getFullYear();
  return Array.from({ length: n }, (_, i) => y - (n - 1 - i));
}

export function weekShortLabel(d: Date): string {
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export function monthShortLabel(d: Date): string {
  return d.toLocaleDateString("es-AR", { month: "short", year: "2-digit" });
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function dayKeyLocal(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseISODateLocal(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

/** Días consecutivos desde `from` hasta `to` (inclusive), ambos normalizados al inicio del día. */
export function eachDayInclusive(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  const cur = startOfDay(from);
  const end = startOfDay(to);
  let guard = 0;
  while (cur <= end && guard++ < 400) {
    out.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** Lunes de cada semana que interseca [from, hasta]. */
export function weekStartsInRange(from: Date, to: Date): Date[] {
  const end = endOfDay(to);
  const start = startOfWeekMonday(from);
  const out: Date[] = [];
  const cur = new Date(start);
  let guard = 0;
  while (cur <= end && guard++ < 60) {
    out.push(new Date(cur));
    cur.setDate(cur.getDate() + 7);
  }
  return out;
}

export function countByWeek<T extends { createdAt: Date | null }>(rows: T[], weekStarts: Date[]): number[] {
  const counts = weekStarts.map(() => 0);
  const endOfWeek = (ws: Date) => {
    const e = new Date(ws);
    e.setDate(e.getDate() + 7);
    return e.getTime();
  };
  for (const row of rows) {
    const t = row.createdAt?.getTime();
    if (t == null || Number.isNaN(t)) continue;
    for (let i = 0; i < weekStarts.length; i++) {
      const a = weekStarts[i].getTime();
      const b = endOfWeek(weekStarts[i]);
      if (t >= a && t < b) {
        counts[i]++;
        break;
      }
    }
  }
  return counts;
}

export function countByMonth<T extends { createdAt: Date | null }>(rows: T[], monthStarts: Date[]): number[] {
  const counts = monthStarts.map(() => 0);
  for (const row of rows) {
    const t = row.createdAt?.getTime();
    if (t == null || Number.isNaN(t)) continue;
    for (let i = 0; i < monthStarts.length; i++) {
      const a = monthStarts[i].getTime();
      const b = new Date(monthStarts[i].getFullYear(), monthStarts[i].getMonth() + 1, 1).getTime();
      if (t >= a && t < b) {
        counts[i]++;
        break;
      }
    }
  }
  return counts;
}

export function countByYear<T extends { createdAt: Date | null }>(rows: T[], years: number[]): number[] {
  const counts = years.map(() => 0);
  for (const row of rows) {
    if (!row.createdAt) continue;
    const y = row.createdAt.getFullYear();
    const idx = years.indexOf(y);
    if (idx >= 0) counts[idx]++;
  }
  return counts;
}

export function countByDay<T extends { createdAt: Date | null }>(rows: T[], days: Date[]): number[] {
  const keys = days.map((d) => dayKeyLocal(startOfDay(d)));
  const counts = keys.map(() => 0);
  const index = new Map(keys.map((k, i) => [k, i]));
  for (const row of rows) {
    if (!row.createdAt) continue;
    const k = dayKeyLocal(row.createdAt);
    const idx = index.get(k);
    if (idx !== undefined) counts[idx]++;
  }
  return counts;
}

export type VistaPeriodo = "semana" | "mes" | "anio" | "rango";

export type ResolvedActivityPeriod =
  | {
      vista: "semana" | "mes" | "anio";
      since: Date;
      until: Date;
      bucket: "week" | "month" | "year";
      labels: string[];
      weekStarts?: Date[];
      monthStarts?: Date[];
      years?: number[];
      helpText: string;
    }
  | {
      vista: "rango";
      since: Date;
      until: Date;
      bucket: "day" | "rangeWeek";
      labels: string[];
      days?: Date[];
      weekStarts?: Date[];
      helpText: string;
    };

function formatRangeDesdeHasta(desde: Date, hasta: Date): string {
  return `${desde.toLocaleDateString("es-AR")} — ${hasta.toLocaleDateString("es-AR")}`;
}

/** Interpreta query de `/admin` para actividad (vista + opcional rango de fechas). */
export function resolveActivityPeriod(query: { vista?: string; desde?: string; hasta?: string }): ResolvedActivityPeriod {
  const raw = (query.vista ?? "semana").toLowerCase();
  const vista: VistaPeriodo = ["semana", "mes", "anio", "rango"].includes(raw) ? (raw as VistaPeriodo) : "semana";

  if (vista === "semana") {
    const weekStarts = lastNWeekStarts(12);
    const last = weekStarts[weekStarts.length - 1];
    const until = new Date(last);
    until.setDate(until.getDate() + 7);
    until.setMilliseconds(until.getMilliseconds() - 1);
    return {
      vista: "semana",
      since: weekStarts[0],
      until,
      bucket: "week",
      labels: weekStarts.map(weekShortLabel),
      weekStarts,
      helpText: "Últimas 12 semanas (cada barra = registros nuevos desde el lunes hasta el domingo). Compará barras para ver si sube o baja el ritmo.",
    };
  }

  if (vista === "mes") {
    const monthStarts = lastNMonthStarts(12);
    const until = endOfMonth(monthStarts[monthStarts.length - 1]);
    return {
      vista: "mes",
      since: monthStarts[0],
      until,
      bucket: "month",
      labels: monthStarts.map(monthShortLabel),
      monthStarts,
      helpText: "Últimos 12 meses calendario. Cada barra = actividad en ese mes.",
    };
  }

  if (vista === "anio") {
    const years = lastNYears(6);
    const since = new Date(years[0], 0, 1);
    const until = new Date(years[years.length - 1], 11, 31, 23, 59, 59, 999);
    return {
      vista: "anio",
      since,
      until,
      bucket: "year",
      labels: years.map(String),
      years,
      helpText: "Últimos 6 años calendario. Cada barra = total en ese año.",
    };
  }

  let hasta = parseISODateLocal(query.hasta) ?? new Date();
  hasta = endOfDay(hasta);
  let desde = parseISODateLocal(query.desde) ?? (() => {
    const d = new Date(hasta);
    d.setDate(d.getDate() - 29);
    return startOfDay(d);
  })();
  desde = startOfDay(desde);
  if (desde.getTime() > hasta.getTime()) {
    const t = desde;
    desde = startOfDay(hasta);
    hasta = endOfDay(t);
  }
  const spanMs = hasta.getTime() - desde.getTime();
  const spanDays = Math.ceil(spanMs / 86400000) + 1;
  const maxDays = 366;
  let hastaAdj = hasta;
  let desdeAdj = desde;
  if (spanDays > maxDays) {
    hastaAdj = endOfDay(new Date(desdeAdj));
    hastaAdj.setDate(hastaAdj.getDate() + maxDays - 1);
  }

  const finalSpan = Math.ceil((hastaAdj.getTime() - desdeAdj.getTime()) / 86400000) + 1;

  if (finalSpan <= 31) {
    const days = eachDayInclusive(desdeAdj, hastaAdj);
    return {
      vista: "rango",
      since: desdeAdj,
      until: hastaAdj,
      bucket: "day",
      labels: days.map((d) => d.toLocaleDateString("es-AR", { day: "numeric", month: "short" })),
      days,
      helpText: `Por día (${formatRangeDesdeHasta(desdeAdj, hastaAdj)}). Ideal para ver picos en pocos días.`,
    };
  }

  const weekStarts = weekStartsInRange(desdeAdj, hastaAdj);
  return {
    vista: "rango",
    since: desdeAdj,
    until: hastaAdj,
    bucket: "rangeWeek",
    labels: weekStarts.map(weekShortLabel),
    weekStarts,
    helpText: `Por semana (${formatRangeDesdeHasta(desdeAdj, hastaAdj)}). Mejor para rangos largos.`,
  };
}

export function applyActivityBucket<T extends { createdAt: Date | null }>(
  rows: T[],
  period: ResolvedActivityPeriod,
): number[] {
  if (period.weekStarts && (period.bucket === "week" || period.bucket === "rangeWeek")) {
    return countByWeek(rows, period.weekStarts);
  }
  if (period.bucket === "month" && period.monthStarts) return countByMonth(rows, period.monthStarts);
  if (period.bucket === "year" && period.years) return countByYear(rows, period.years);
  if (period.bucket === "day" && period.days) return countByDay(rows, period.days);
  return [];
}
