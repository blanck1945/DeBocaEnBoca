/**
 * Tipos y validación de `job_work_documents.payload` (JSON en BD).
 */

export type BudgetMaterialLine = {
  description: string;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  lineTotal?: number;
};

export type BudgetPayload = {
  materials: BudgetMaterialLine[];
  laborAmount?: number;
  tax?: number;
  currency?: string;
  notes?: string;
  total?: number;
};

export type CompletionPayload = {
  workDescription: string;
  items?: string[];
};

export function defaultBudgetPayload(): BudgetPayload {
  return { materials: [], laborAmount: 0, tax: 0, currency: "ARS", notes: "", total: 0 };
}

export function defaultCompletionPayload(): CompletionPayload {
  return { workDescription: "", items: [] };
}

export function computeBudgetTotal(p: BudgetPayload): number {
  let sum = 0;
  for (const m of p.materials) {
    const qty = Number(m.quantity);
    const up = Number(m.unitPrice);
    const line =
      m.lineTotal != null && !Number.isNaN(Number(m.lineTotal))
        ? Number(m.lineTotal)
        : !Number.isNaN(qty) && !Number.isNaN(up)
          ? qty * up
          : 0;
    sum += line;
  }
  sum += Number(p.laborAmount) || 0;
  sum += Number(p.tax) || 0;
  return Math.round(sum * 100) / 100;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function normalizeBudgetPayload(raw: unknown): BudgetPayload | { error: string } {
  if (raw == null) return defaultBudgetPayload();
  if (!isRecord(raw)) return { error: "payload inválido" };

  const materialsIn = raw.materials;
  const materials: BudgetMaterialLine[] = [];
  if (Array.isArray(materialsIn)) {
    for (const row of materialsIn) {
      if (!isRecord(row)) continue;
      const desc = String(row.description ?? "").trim();
      if (!desc) continue;
      const quantity =
        row.quantity === undefined || row.quantity === null || row.quantity === ""
          ? undefined
          : Number(row.quantity);
      const unitPrice =
        row.unitPrice === undefined || row.unitPrice === null || row.unitPrice === ""
          ? undefined
          : Number(row.unitPrice);
      const lineTotal =
        row.lineTotal === undefined || row.lineTotal === null || row.lineTotal === ""
          ? undefined
          : Number(row.lineTotal);
      materials.push({
        description: desc,
        ...(quantity !== undefined && !Number.isNaN(quantity) ? { quantity } : {}),
        ...(row.unit != null && String(row.unit).trim() ? { unit: String(row.unit).trim() } : {}),
        ...(unitPrice !== undefined && !Number.isNaN(unitPrice) ? { unitPrice } : {}),
        ...(lineTotal !== undefined && !Number.isNaN(lineTotal) ? { lineTotal } : {}),
      });
    }
  }

  const laborAmount =
    raw.laborAmount === undefined || raw.laborAmount === null || raw.laborAmount === ""
      ? 0
      : Number(raw.laborAmount);
  const tax =
    raw.tax === undefined || raw.tax === null || raw.tax === "" ? 0 : Number(raw.tax);
  if (Number.isNaN(laborAmount) || Number.isNaN(tax)) return { error: "montos inválidos" };

  const currency =
    raw.currency != null && String(raw.currency).trim() ? String(raw.currency).trim() : "ARS";
  const notes = raw.notes != null ? String(raw.notes) : "";

  const base: BudgetPayload = {
    materials,
    laborAmount,
    tax,
    currency,
    notes,
  };
  base.total = computeBudgetTotal(base);
  return base;
}

export function normalizeCompletionPayload(raw: unknown): CompletionPayload | { error: string } {
  if (raw == null) return defaultCompletionPayload();
  if (!isRecord(raw)) return { error: "payload inválido" };
  const workDescription = String(raw.workDescription ?? "").trim();
  const itemsRaw = raw.items;
  const items: string[] = [];
  if (Array.isArray(itemsRaw)) {
    for (const it of itemsRaw) {
      const s = String(it ?? "").trim();
      if (s) items.push(s);
    }
  }
  return { workDescription, items: items.length ? items : undefined };
}

export function parseStoredPayload(
  kind: "budget" | "completion",
  json: string,
): BudgetPayload | CompletionPayload | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    return { error: "JSON inválido" };
  }
  return kind === "budget" ? normalizeBudgetPayload(parsed) : normalizeCompletionPayload(parsed);
}
