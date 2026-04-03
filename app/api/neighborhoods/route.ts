import { NextResponse } from "next/server";
import { db } from "@/db";
import { neighborhoods } from "@/db/schema";
import { asc } from "drizzle-orm";

export async function GET() {
  const all = await db
    .select({
      id: neighborhoods.id,
      name: neighborhoods.name,
      slug: neighborhoods.slug,
      jurisdiction: neighborhoods.jurisdiction,
    })
    .from(neighborhoods)
    .orderBy(asc(neighborhoods.jurisdiction), asc(neighborhoods.name));
  return NextResponse.json(all);
}
