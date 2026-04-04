/**
 * Lista todos los features (producto + flags opcionales) en tabla con bordes.
 * Uso: npm run features
 */
import "../db/load-env";
import { getAllFeatureStatusRows } from "../lib/feature-flags";

const W_FEATURE = 30;
const W_V2 = 4;
const W_ESTADO = 10;
const W_NOTAS = 44;

function padCell(s: string, w: number): string {
  const t = s.length > w ? `${s.slice(0, w - 1)}…` : s;
  return t + " ".repeat(Math.max(0, w - t.length));
}

function wrapWords(text: string, maxWidth: number): string[] {
  if (maxWidth < 1) return [""];
  const words = text.trim().split(/\s+/);
  if (words.length === 1 && words[0] === "") return [""];
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!w) continue;
    const test = line ? `${line} ${w}` : w;
    if (test.length <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      if (w.length > maxWidth) {
        let rest = w;
        while (rest.length > maxWidth) {
          lines.push(rest.slice(0, maxWidth));
          rest = rest.slice(maxWidth);
        }
        line = rest;
      } else {
        line = w;
      }
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function rowLine(c1: string, c2: string, c3: string, c4: string): string {
  return `│ ${padCell(c1, W_FEATURE)} │ ${padCell(c2, W_V2)} │ ${padCell(c3, W_ESTADO)} │ ${padCell(c4, W_NOTAS)} │`;
}

function sep(top: "┌" | "├" | "└", mid: "┬" | "┼" | "┴", end: "┐" | "┤" | "┘"): string {
  const h = (n: number) => "─".repeat(n);
  return `${top}${h(W_FEATURE + 2)}${mid}${h(W_V2 + 2)}${mid}${h(W_ESTADO + 2)}${mid}${h(W_NOTAS + 2)}${end}`;
}

const rows = getAllFeatureStatusRows();

console.log("");
console.log("  De boca a boca — features (ACTIVO = en código o flag en true)");
console.log("");

console.log("  " + sep("┌", "┬", "┐"));
console.log("  " + rowLine("Feature", "V2", "Estado", "Notas"));
console.log("  " + sep("├", "┼", "┤"));

for (let idx = 0; idx < rows.length; idx++) {
  const r = rows[idx]!;
  const nameLines = wrapWords(r.name, W_FEATURE);
  const notasLines = wrapWords(r.notas, W_NOTAS);
  const n = Math.max(nameLines.length, notasLines.length, 1);
  const names = [...nameLines, ...Array.from({ length: n - nameLines.length }, () => "")];
  const notas = [...notasLines, ...Array.from({ length: n - notasLines.length }, () => "")];
  for (let i = 0; i < n; i++) {
    const est = i === 0 ? r.estado : "";
    const v2 = i === 0 ? r.v2Label : "";
    console.log("  " + rowLine(names[i] ?? "", v2, est, notas[i] ?? ""));
  }
  if (idx < rows.length - 1) {
    console.log("  " + sep("├", "┼", "┤"));
  }
}

console.log("  " + sep("└", "┴", "┘"));

const nAct = rows.filter((r) => r.estado === "ACTIVO").length;
const nInact = rows.filter((r) => r.estado === "INACTIVO").length;
console.log("");
console.log(`  Total: ${rows.length} features — ${nAct} activos, ${nInact} inactivos.`);
console.log("");
console.log("  Columna V2: paquete beta (FEATURE_V2_ENABLED + flags). Valor exacto \"true\" en cada variable.");
console.log("  Cargando .env.local y .env (ver db/load-env.ts).");
console.log("");
