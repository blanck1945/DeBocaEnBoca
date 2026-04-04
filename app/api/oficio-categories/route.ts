import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioCategories } from "@/db/schema";
import { asc } from "drizzle-orm";

export async function GET() {
  const rows = await db
    .select({
      id: oficioCategories.id,
      name: oficioCategories.name,
      icon: oficioCategories.icon,
      slug: oficioCategories.slug,
    })
    .from(oficioCategories)
    .orderBy(asc(oficioCategories.name));

  return NextResponse.json(rows);
}
