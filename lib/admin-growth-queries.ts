import { db } from "@/db";
import { appointments, forumComments, forumPosts, reviews, user } from "@/db/schema";
import { and, count, gte, lte } from "drizzle-orm";
import { deltaPct, monthOverMonthWindows, weekOverWeekWindows, yearOverYearWindows, type DeltaDisplay } from "@/lib/admin-growth";

export type GrowthMetricKey = "users" | "reviews" | "posts" | "comments" | "appointments";

export type GrowthTableData = {
  wow: ReturnType<typeof weekOverWeekWindows>;
  mom: ReturnType<typeof monthOverMonthWindows>;
  yoy: ReturnType<typeof yearOverYearWindows>;
  rows: Array<{
    key: GrowthMetricKey;
    label: string;
    wow: DeltaDisplay;
    mom: DeltaDisplay;
    yoy: DeltaDisplay;
  }>;
};

async function nu(since: Date, until: Date) {
  const [row] = await db.select({ n: count() }).from(user).where(and(gte(user.createdAt, since), lte(user.createdAt, until)));
  return row?.n ?? 0;
}
async function nr(since: Date, until: Date) {
  const [row] = await db.select({ n: count() }).from(reviews).where(and(gte(reviews.createdAt, since), lte(reviews.createdAt, until)));
  return row?.n ?? 0;
}
async function np(since: Date, until: Date) {
  const [row] = await db.select({ n: count() }).from(forumPosts).where(and(gte(forumPosts.createdAt, since), lte(forumPosts.createdAt, until)));
  return row?.n ?? 0;
}
async function nc(since: Date, until: Date) {
  const [row] = await db.select({ n: count() }).from(forumComments).where(and(gte(forumComments.createdAt, since), lte(forumComments.createdAt, until)));
  return row?.n ?? 0;
}
async function na(since: Date, until: Date) {
  const [row] = await db.select({ n: count() }).from(appointments).where(and(gte(appointments.createdAt, since), lte(appointments.createdAt, until)));
  return row?.n ?? 0;
}

export async function loadGrowthTableData(): Promise<GrowthTableData> {
  const wow = weekOverWeekWindows();
  const mom = monthOverMonthWindows();
  const yoy = yearOverYearWindows();

  const [
    uWc,
    uWp,
    uMc,
    uMp,
    uYc,
    uYp,
    rWc,
    rWp,
    rMc,
    rMp,
    rYc,
    rYp,
    pWc,
    pWp,
    pMc,
    pMp,
    pYc,
    pYp,
    cWc,
    cWp,
    cMc,
    cMp,
    cYc,
    cYp,
    aWc,
    aWp,
    aMc,
    aMp,
    aYc,
    aYp,
  ] = await Promise.all([
    nu(wow.current.since, wow.current.until),
    nu(wow.previous.since, wow.previous.until),
    nu(mom.current.since, mom.current.until),
    nu(mom.previous.since, mom.previous.until),
    nu(yoy.current.since, yoy.current.until),
    nu(yoy.previous.since, yoy.previous.until),
    nr(wow.current.since, wow.current.until),
    nr(wow.previous.since, wow.previous.until),
    nr(mom.current.since, mom.current.until),
    nr(mom.previous.since, mom.previous.until),
    nr(yoy.current.since, yoy.current.until),
    nr(yoy.previous.since, yoy.previous.until),
    np(wow.current.since, wow.current.until),
    np(wow.previous.since, wow.previous.until),
    np(mom.current.since, mom.current.until),
    np(mom.previous.since, mom.previous.until),
    np(yoy.current.since, yoy.current.until),
    np(yoy.previous.since, yoy.previous.until),
    nc(wow.current.since, wow.current.until),
    nc(wow.previous.since, wow.previous.until),
    nc(mom.current.since, mom.current.until),
    nc(mom.previous.since, mom.previous.until),
    nc(yoy.current.since, yoy.current.until),
    nc(yoy.previous.since, yoy.previous.until),
    na(wow.current.since, wow.current.until),
    na(wow.previous.since, wow.previous.until),
    na(mom.current.since, mom.current.until),
    na(mom.previous.since, mom.previous.until),
    na(yoy.current.since, yoy.current.until),
    na(yoy.previous.since, yoy.previous.until),
  ]);

  const mk = (wc: number, wp: number, mc: number, mp: number, yc: number, yp: number) => ({
    wow: deltaPct(wc, wp),
    mom: deltaPct(mc, mp),
    yoy: deltaPct(yc, yp),
  });

  const rows: GrowthTableData["rows"] = [
    { key: "users", label: "Usuarios nuevos", ...mk(uWc, uWp, uMc, uMp, uYc, uYp) },
    { key: "reviews", label: "Reseñas", ...mk(rWc, rWp, rMc, rMp, rYc, rYp) },
    { key: "posts", label: "Posts foro", ...mk(pWc, pWp, pMc, pMp, pYc, pYp) },
    { key: "comments", label: "Comentarios foro", ...mk(cWc, cWp, cMc, cMp, cYc, cYp) },
    { key: "appointments", label: "Citas", ...mk(aWc, aWp, aMc, aMp, aYc, aYp) },
  ];

  return { wow, mom, yoy, rows };
}
