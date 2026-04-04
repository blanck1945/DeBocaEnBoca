import type { BudgetPayload, CompletionPayload } from "@/lib/job-documents-payload";
import { computeBudgetTotal } from "@/lib/job-documents-payload";

const HEADER = "De boca a boca";

function money(n: number, currency: string) {
  const cur = currency || "ARS";
  try {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${cur} ${n.toFixed(2)}`;
  }
}

/** Texto listo para enviar por WhatsApp (presupuesto). */
export function formatBudgetWhatsApp(payload: BudgetPayload, clientName: string | null | undefined): string {
  const total = computeBudgetTotal(payload);
  const lines: string[] = [];
  lines.push(`📋 *Presupuesto* — ${HEADER}`);
  if (clientName?.trim()) lines.push(`Cliente: *${clientName.trim()}*`);
  lines.push("");
  lines.push("*Materiales*");
  if (payload.materials.length === 0) lines.push("— (sin ítems cargados)");
  for (const m of payload.materials) {
    const qty = m.quantity != null ? `${m.quantity}${m.unit ? ` ${m.unit}` : ""}` : "";
    const unitP = m.unitPrice != null ? money(m.unitPrice, payload.currency ?? "ARS") : "";
    const sub =
      m.lineTotal != null
        ? money(m.lineTotal, payload.currency ?? "ARS")
        : m.quantity != null && m.unitPrice != null
          ? money(m.quantity * m.unitPrice, payload.currency ?? "ARS")
          : "";
    const mid = [qty, unitP].filter(Boolean).join(" × ");
    lines.push(`• ${m.description}${mid ? ` (${mid})` : ""}${sub ? ` → ${sub}` : ""}`);
  }
  lines.push("");
  lines.push(`Mano de obra: ${money(Number(payload.laborAmount) || 0, payload.currency ?? "ARS")}`);
  lines.push(`Impuestos / otros: ${money(Number(payload.tax) || 0, payload.currency ?? "ARS")}`);
  lines.push("");
  lines.push(`*Total: ${money(total, payload.currency ?? "ARS")}*`);
  if (payload.notes?.trim()) {
    lines.push("");
    lines.push(`Notas: ${payload.notes.trim()}`);
  }
  return lines.join("\n");
}

/** Texto listo para enviar por WhatsApp (fin de obra). */
export function formatCompletionWhatsApp(
  payload: CompletionPayload,
  clientName: string | null | undefined,
): string {
  const lines: string[] = [];
  lines.push(`✅ *Fin de obra* — ${HEADER}`);
  if (clientName?.trim()) lines.push(`Cliente: *${clientName.trim()}*`);
  lines.push("");
  lines.push(payload.workDescription.trim() || "—");
  if (payload.items?.length) {
    lines.push("");
    lines.push("*Detalle*");
    for (const it of payload.items) lines.push(`• ${it}`);
  }
  return lines.join("\n");
}
