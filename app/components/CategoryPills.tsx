"use client";

import { useRouter } from "next/navigation";
import { useOptionalBuscarCompare } from "@/app/buscar/BuscarCompareContext";

const ALL_CATEGORIES = [
  { label: "Plomería", slug: "plomeria", icon: "🔧" },
  { label: "Gasista", slug: "gasista", icon: "🔥" },
  { label: "Electricidad", slug: "electricidad", icon: "⚡" },
  { label: "Pintura", slug: "pintura", icon: "🖌️" },
  { label: "Personal doméstico", slug: "personal-domestico", icon: "🏠" },
  { label: "Carpintería", slug: "carpinteria", icon: "🪚" },
  { label: "Cerrajería", slug: "cerrajeria", icon: "🔑" },
  { label: "Jardinería", slug: "jardineria", icon: "🌿" },
  { label: "Mudanzas", slug: "mudanzas", icon: "📦" },
  { label: "Albañilería", slug: "albanileria", icon: "🧱" },
  { label: "Herrería", slug: "herreria", icon: "⚙️" },
  { label: "Vidriería", slug: "vidrieria", icon: "🪟" },
  { label: "Techista", slug: "techista", icon: "🔨" },
];

type Props = {
  activeCategorias: string[];
  baseParams: Record<string, string | undefined>;
};

export default function CategoryPills({ activeCategorias, baseParams }: Props) {
  const router = useRouter();
  const compareCtx = useOptionalBuscarCompare();

  function buildUrl(newCategorias: string[]) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(baseParams)) {
      if (k === "categorias" || k === "page" || k === "compare") continue;
      if (v != null && v !== "") p.set(k, v);
    }
    if (compareCtx && compareCtx.ids.length > 0) {
      p.set("compare", compareCtx.ids.join(","));
    } else if (baseParams.compare) {
      p.set("compare", baseParams.compare);
    }
    if (newCategorias.length) p.set("categorias", newCategorias.join(","));
    const s = p.toString();
    return s ? `/buscar?${s}` : "/buscar";
  }

  function toggle(slug: string) {
    const next = activeCategorias.includes(slug)
      ? activeCategorias.filter((s) => s !== slug)
      : [...activeCategorias, slug];
    router.push(buildUrl(next));
  }

  function clearAll() {
    router.push(buildUrl([]));
  }

  const noneActive = activeCategorias.length === 0;

  const pillBase: React.CSSProperties = {
    padding: "0.375rem 0.875rem",
    borderRadius: 100,
    fontSize: "0.875rem",
    fontWeight: 500,
    cursor: "pointer",
    border: "none",
    fontFamily: "'DM Sans', sans-serif",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.25rem",
    transition: "background 0.1s, color 0.1s",
  };

  return (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
      <button
        type="button"
        onClick={clearAll}
        style={{
          ...pillBase,
          background: noneActive ? "var(--amber-500)" : "rgba(255,255,255,0.1)",
          color: noneActive ? "var(--blue-950)" : "rgba(255,255,255,0.8)",
          outline: "1px solid " + (noneActive ? "var(--amber-500)" : "rgba(255,255,255,0.15)"),
        }}
      >
        Todos
      </button>

      {ALL_CATEGORIES.map((cat) => {
        const active = activeCategorias.includes(cat.slug);
        return (
          <button
            key={cat.slug}
            type="button"
            onClick={() => toggle(cat.slug)}
            style={{
              ...pillBase,
              background: active ? "var(--amber-500)" : "rgba(255,255,255,0.1)",
              color: active ? "var(--blue-950)" : "rgba(255,255,255,0.8)",
              outline: "1px solid " + (active ? "var(--amber-500)" : "rgba(255,255,255,0.15)"),
            }}
          >
            {active && <span style={{ fontSize: "0.75rem" }}>✓</span>}
            {cat.icon} {cat.label}
          </button>
        );
      })}
    </div>
  );
}
