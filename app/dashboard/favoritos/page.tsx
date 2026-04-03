import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  userFavoriteProfiles,
  oficioProfiles,
  oficioCategories,
  neighborhoods,
  user,
  favoriteLists,
} from "@/db/schema";
import { eq, and, desc, isNull, asc } from "drizzle-orm";
import { getDashboardContext } from "@/lib/dashboard-data";
import FavoritosCreateList from "./FavoritosCreateList";

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.875rem" }}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}

export default async function FavoritosPage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>;
}) {
  const ctx = await getDashboardContext();
  if (!ctx?.session?.user?.id) {
    redirect("/login");
  }

  const userId = ctx.session.user.id;
  const { list: listParam } = await searchParams;

  const lists = await db
    .select({
      id: favoriteLists.id,
      name: favoriteLists.name,
      sortOrder: favoriteLists.sortOrder,
    })
    .from(favoriteLists)
    .where(eq(favoriteLists.userId, userId))
    .orderBy(asc(favoriteLists.sortOrder), asc(favoriteLists.id));

  const filters = [eq(userFavoriteProfiles.userId, userId), eq(oficioProfiles.status, "approved")];

  if (listParam === "uncategorized") {
    filters.push(isNull(userFavoriteProfiles.listId)!);
  } else if (listParam) {
    const lid = parseInt(listParam, 10);
    if (!Number.isNaN(lid) && lid > 0) {
      filters.push(eq(userFavoriteProfiles.listId, lid));
    }
  }

  const rows = await db
    .select({
      oficioProfileId: userFavoriteProfiles.oficioProfileId,
      listId: userFavoriteProfiles.listId,
      bio: oficioProfiles.bio,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      listName: favoriteLists.name,
    })
    .from(userFavoriteProfiles)
    .innerJoin(oficioProfiles, eq(userFavoriteProfiles.oficioProfileId, oficioProfiles.id))
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .leftJoin(favoriteLists, eq(userFavoriteProfiles.listId, favoriteLists.id))
    .where(and(...filters))
    .orderBy(desc(userFavoriteProfiles.createdAt));

  const isAll = !listParam;
  const isUncat = listParam === "uncategorized";

  return (
    <div>
      <h1
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1.5rem",
          color: "var(--blue-950)",
          marginBottom: "0.5rem",
        }}
      >
        Favoritos
      </h1>
      <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", marginBottom: "1rem" }}>
        Profesionales que guardaste para ver después.
      </p>

      <div style={{ marginBottom: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <FavoritosCreateList />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          <Link
            href="/dashboard/favoritos"
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: 10,
              fontSize: "0.875rem",
              fontWeight: isAll ? 700 : 500,
              background: isAll ? "var(--blue-50)" : "transparent",
              color: isAll ? "var(--blue-600)" : "var(--gray-600)",
              textDecoration: "none",
              border: "1.5px solid " + (isAll ? "var(--blue-200)" : "var(--gray-200)"),
            }}
          >
            Todos
          </Link>
          <Link
            href="/dashboard/favoritos?list=uncategorized"
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: 10,
              fontSize: "0.875rem",
              fontWeight: isUncat ? 700 : 500,
              background: isUncat ? "var(--blue-50)" : "transparent",
              color: isUncat ? "var(--blue-600)" : "var(--gray-600)",
              textDecoration: "none",
              border: "1.5px solid " + (isUncat ? "var(--blue-200)" : "var(--gray-200)"),
            }}
          >
            Sin carpeta
          </Link>
          {lists.map((l) => {
            const active = listParam === String(l.id);
            return (
              <Link
                key={l.id}
                href={`/dashboard/favoritos?list=${l.id}`}
                style={{
                  padding: "0.35rem 0.75rem",
                  borderRadius: 10,
                  fontSize: "0.875rem",
                  fontWeight: active ? 700 : 500,
                  background: active ? "var(--blue-50)" : "transparent",
                  color: active ? "var(--blue-600)" : "var(--gray-600)",
                  textDecoration: "none",
                  border: "1.5px solid " + (active ? "var(--blue-200)" : "var(--gray-200)"),
                }}
              >
                {l.name}
              </Link>
            );
          })}
        </div>
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "3rem 2rem",
            background: "#fff",
            border: "1.5px dashed var(--gray-200)",
            borderRadius: 14,
          }}
        >
          <p style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>♡</p>
          <p style={{ color: "var(--gray-600)" }}>No hay favoritos en esta vista.</p>
          <Link
            href="/buscar"
            style={{ display: "inline-block", marginTop: "1rem", color: "var(--blue-600)", fontWeight: 600 }}
          >
            Buscar profesionales →
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {rows.map((r) => (
            <Link
              key={r.oficioProfileId}
              href={`/oficio/${r.oficioProfileId}`}
              style={{
                display: "flex",
                gap: "1.25rem",
                padding: "1.25rem 1.5rem",
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 14,
                textDecoration: "none",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "var(--blue-600)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Fraunces', Georgia, serif",
                  fontWeight: 700,
                  fontSize: "1.25rem",
                  flexShrink: 0,
                }}
              >
                {r.userName?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)" }}>{r.userName ?? "Profesional"}</p>
                <p style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 500 }}>
                  {r.categoryIcon} {r.categoryName}
                  {r.neighborhoodName && <span style={{ color: "var(--gray-400)" }}> · {r.neighborhoodName}</span>}
                </p>
                {r.listName && (
                  <p style={{ fontSize: "0.75rem", color: "var(--gray-500)", marginTop: "0.2rem" }}>📁 {r.listName}</p>
                )}
                {r.bio && (
                  <p
                    style={{
                      marginTop: "0.35rem",
                      fontSize: "0.9rem",
                      color: "var(--gray-600)",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {r.bio}
                  </p>
                )}
                <div style={{ marginTop: "0.35rem", display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <Stars value={r.avgRating} />
                  <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>
                    {r.reviewCount} reseña{r.reviewCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
