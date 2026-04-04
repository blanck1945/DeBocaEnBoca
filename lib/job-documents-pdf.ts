import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { BudgetPayload, CompletionPayload } from "@/lib/job-documents-payload";
import { computeBudgetTotal } from "@/lib/job-documents-payload";

const MARGIN = 50;
const LINE_HEIGHT = 14;
const MAX_WIDTH_PT = 495;

function money(n: number, currency: string) {
  const cur = currency || "ARS";
  try {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${cur} ${n.toFixed(2)}`;
  }
}

function wrapLine(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = words[0]!;
  for (let i = 1; i < words.length; i++) {
    const w = words[i]!;
    const trial = `${current} ${w}`;
    if (font.widthOfTextAtSize(trial, size) <= MAX_WIDTH_PT) {
      current = trial;
    } else {
      lines.push(current);
      current = w;
    }
  }
  lines.push(current);
  return lines;
}

export async function generateJobDocumentPdf(params: {
  kind: "budget" | "completion";
  clientName: string | null;
  clientPhone: string | null;
  payload: BudgetPayload | CompletionPayload;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  let y = page.getHeight() - MARGIN;

  const title =
    params.kind === "budget" ? "Presupuesto — De boca a boca" : "Informe de fin de obra — De boca a boca";
  page.drawText(title, { x: MARGIN, y, size: 16, font: fontBold, color: rgb(0.1, 0.1, 0.15) });
  y -= LINE_HEIGHT * 2;

  if (params.clientName?.trim()) {
    page.drawText(`Cliente: ${params.clientName.trim()}`, { x: MARGIN, y, size: 11, font });
    y -= LINE_HEIGHT;
  }
  if (params.clientPhone?.trim()) {
    page.drawText(`Teléfono: ${params.clientPhone.trim()}`, { x: MARGIN, y, size: 11, font });
    y -= LINE_HEIGHT;
  }
  y -= LINE_HEIGHT;

  if (params.kind === "budget") {
    const p = params.payload as BudgetPayload;
    const total = computeBudgetTotal(p);
    page.drawText("Materiales", { x: MARGIN, y, size: 12, font: fontBold });
    y -= LINE_HEIGHT * 1.2;
    if (p.materials.length === 0) {
      page.drawText("— Sin ítems", { x: MARGIN, y, size: 10, font, color: rgb(0.35, 0.35, 0.4) });
      y -= LINE_HEIGHT;
    }
    for (const m of p.materials) {
      const sub =
        m.lineTotal != null
          ? m.lineTotal
          : m.quantity != null && m.unitPrice != null
            ? m.quantity * m.unitPrice
            : null;
      const line = `• ${m.description}${sub != null ? ` — ${money(sub, p.currency ?? "ARS")}` : ""}`;
      for (const part of wrapLine(line, font, 10)) {
        if (y < MARGIN + 40) break;
        page.drawText(part, { x: MARGIN, y, size: 10, font });
        y -= LINE_HEIGHT;
      }
    }
    y -= LINE_HEIGHT * 0.5;
    page.drawText(`Mano de obra: ${money(Number(p.laborAmount) || 0, p.currency ?? "ARS")}`, {
      x: MARGIN,
      y,
      size: 11,
      font,
    });
    y -= LINE_HEIGHT;
    page.drawText(`Impuestos / otros: ${money(Number(p.tax) || 0, p.currency ?? "ARS")}`, {
      x: MARGIN,
      y,
      size: 11,
      font,
    });
    y -= LINE_HEIGHT * 1.2;
    page.drawText(`Total: ${money(total, p.currency ?? "ARS")}`, { x: MARGIN, y, size: 12, font: fontBold });
    y -= LINE_HEIGHT * 1.5;
    if (p.notes?.trim()) {
      page.drawText("Notas", { x: MARGIN, y, size: 11, font: fontBold });
      y -= LINE_HEIGHT;
      for (const part of wrapLine(p.notes.trim(), font, 10)) {
        if (y < MARGIN) break;
        page.drawText(part, { x: MARGIN, y, size: 10, font });
        y -= LINE_HEIGHT;
      }
    }
  } else {
    const p = params.payload as CompletionPayload;
    for (const part of wrapLine(p.workDescription.trim() || "—", font, 11)) {
      if (y < MARGIN) break;
      page.drawText(part, { x: MARGIN, y, size: 11, font });
      y -= LINE_HEIGHT;
    }
    if (p.items?.length) {
      y -= LINE_HEIGHT * 0.5;
      page.drawText("Detalle", { x: MARGIN, y, size: 12, font: fontBold });
      y -= LINE_HEIGHT;
      for (const it of p.items) {
        const line = `• ${it}`;
        for (const part of wrapLine(line, font, 10)) {
          if (y < MARGIN) break;
          page.drawText(part, { x: MARGIN, y, size: 10, font });
          y -= LINE_HEIGHT;
        }
      }
    }
  }

  const bytes = await doc.save();
  return bytes;
}
