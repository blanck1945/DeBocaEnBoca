import { db } from "@/db";
import { reviews, forumPosts, appointments } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function last6MonthKeys(): string[] {
  const keys: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 5; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    keys.push(`${x.getFullYear()}-${pad2(x.getMonth() + 1)}`);
  }
  return keys;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-AR", { month: "short", year: "2-digit" });
}

export type EstadisticasProfile = {
  id: number;
  status: string;
  avgRating: number | null;
  reviewCount: number | null;
};

export type EstadisticasComputed = {
  monthKeys: string[];
  mentionCount: number;
  citasPorEstado: { scheduled: number; completed: number; cancelled: number };
  totalCitas: number;
  totalReviews: number;
  dist: { star: number; count: number }[];
  reviewsByMonth: Record<string, number>;
  maxMonthCount: number;
  mentionsByMonth: Record<string, number>;
  maxMentionsMonth: number;
  citasByMonth: Record<string, number>;
  maxCitasMonth: number;
  avgPunt: number | null;
  avgCal: number | null;
  avgLimp: number | null;
};

export async function computeEstadisticasData(
  profile: EstadisticasProfile,
  userId: string,
): Promise<EstadisticasComputed> {
  const [mentionPosts, userAppointments, allReviews] = await Promise.all([
    db
      .select({ createdAt: forumPosts.createdAt })
      .from(forumPosts)
      .where(eq(forumPosts.mentionedProfileId, profile.id)),
    db
      .select({ status: appointments.status, date: appointments.date })
      .from(appointments)
      .where(eq(appointments.userId, userId)),
    db
      .select({
        rating: reviews.rating,
        createdAt: reviews.createdAt,
        scorePuntualidad: reviews.scorePuntualidad,
        scoreCalidad: reviews.scoreCalidad,
        scoreLimpieza: reviews.scoreLimpieza,
      })
      .from(reviews)
      .where(eq(reviews.oficioProfileId, profile.id))
      .orderBy(desc(reviews.createdAt)),
  ]);

  const mentionCount = mentionPosts.length;

  const citasPorEstado = {
    scheduled: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const a of userAppointments) {
    if (a.status === "scheduled") citasPorEstado.scheduled++;
    else if (a.status === "completed") citasPorEstado.completed++;
    else if (a.status === "cancelled") citasPorEstado.cancelled++;
  }
  const totalCitas = userAppointments.length;

  const total = allReviews.length;

  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: allReviews.filter((r) => r.rating === star).length,
  }));

  const monthKeys = last6MonthKeys();
  const monthKeySet = new Set(monthKeys);

  const reviewsByMonth: Record<string, number> = Object.fromEntries(monthKeys.map((k) => [k, 0]));
  for (const r of allReviews) {
    const d = r.createdAt;
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
    if (key in reviewsByMonth) reviewsByMonth[key]++;
  }
  const maxMonthCount = Math.max(1, ...monthKeys.map((k) => reviewsByMonth[k] ?? 0));

  const mentionsByMonth: Record<string, number> = Object.fromEntries(monthKeys.map((k) => [k, 0]));
  for (const row of mentionPosts) {
    const d = row.createdAt;
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
    if (monthKeySet.has(key)) mentionsByMonth[key]++;
  }
  const maxMentionsMonth = Math.max(1, ...monthKeys.map((k) => mentionsByMonth[k] ?? 0));

  const citasByMonth: Record<string, number> = Object.fromEntries(monthKeys.map((k) => [k, 0]));
  for (const a of userAppointments) {
    const ym = a.date.length >= 7 ? a.date.slice(0, 7) : "";
    if (ym && monthKeySet.has(ym)) citasByMonth[ym]++;
  }
  const maxCitasMonth = Math.max(1, ...monthKeys.map((k) => citasByMonth[k] ?? 0));

  const avgSub = (vals: (number | null)[]) => {
    const nums = vals.filter((x): x is number => x != null);
    if (nums.length === 0) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  };

  const avgPunt = avgSub(allReviews.map((r) => r.scorePuntualidad));
  const avgCal = avgSub(allReviews.map((r) => r.scoreCalidad));
  const avgLimp = avgSub(allReviews.map((r) => r.scoreLimpieza));

  return {
    monthKeys,
    mentionCount,
    citasPorEstado,
    totalCitas,
    totalReviews: total,
    dist,
    reviewsByMonth,
    maxMonthCount,
    mentionsByMonth,
    maxMentionsMonth,
    citasByMonth,
    maxCitasMonth,
    avgPunt,
    avgCal,
    avgLimp,
  };
}
