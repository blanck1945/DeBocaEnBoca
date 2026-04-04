import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

/** Rutas públicas relevantes para SEO (sin áreas autenticadas). */
const ENTRIES: {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[0]>["changeFrequency"];
  priority: number;
}[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/buscar", changeFrequency: "weekly", priority: 0.95 },
  { path: "/buscar/cerca", changeFrequency: "weekly", priority: 0.85 },
  { path: "/buscar/comparar", changeFrequency: "weekly", priority: 0.85 },
  { path: "/foro", changeFrequency: "daily", priority: 0.9 },
  { path: "/foro/nuevo", changeFrequency: "monthly", priority: 0.65 },
  { path: "/asistente", changeFrequency: "monthly", priority: 0.7 },
  { path: "/login", changeFrequency: "monthly", priority: 0.5 },
  { path: "/registro", changeFrequency: "monthly", priority: 0.75 },
  { path: "/registrar/oficio", changeFrequency: "weekly", priority: 0.85 },
  { path: "/registrar/oficio/exito", changeFrequency: "monthly", priority: 0.4 },
  { path: "/registrar/oficio/privacidad-dni", changeFrequency: "monthly", priority: 0.4 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const now = new Date();
  return ENTRIES.map(({ path, changeFrequency, priority }) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
