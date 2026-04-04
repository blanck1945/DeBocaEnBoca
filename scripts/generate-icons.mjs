/**
 * Genera assets de marca desde `app/icon.svg`:
 * - app/icon.png (32×32, favicon PNG)
 * - app/apple-icon.png (180×180)
 * - app/favicon.ico (16 + 32 + 48 vía to-ico)
 * - app/opengraph-image.png + app/twitter-image.png (1200×630)
 *
 * Ejecutar: `node scripts/generate-icons.mjs`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import toIco from "to-ico";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const iconSvg = path.join(root, "app", "icon.svg");

async function main() {
  const svgBuf = fs.readFileSync(iconSvg);

  const png32 = await sharp(svgBuf).resize(32, 32).png().toBuffer();
  const png16 = await sharp(svgBuf).resize(16, 16).png().toBuffer();
  const png48 = await sharp(svgBuf).resize(48, 48).png().toBuffer();

  fs.writeFileSync(path.join(root, "app", "icon.png"), png32);
  console.log("[icons] app/icon.png");

  await sharp(svgBuf).resize(180, 180).png().toFile(path.join(root, "app", "apple-icon.png"));
  console.log("[icons] app/apple-icon.png");

  const icoBuf = await toIco([png16, png32, png48], { resize: false });
  fs.writeFileSync(path.join(root, "app", "favicon.ico"), icoBuf);
  console.log("[icons] app/favicon.ico");

  const ogSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0f2040"/>
      <stop offset="100%" style="stop-color:#1e3a8a"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g transform="translate(480 195) scale(2.2)">
    <path fill="#ffffff" d="M11 2.5C5.2 2.5 1 6.3 1 11.4c0 2.2 1.2 4.15 3.05 5.4L1 24l6.6-3.3c.41.06.83.1 1.25.1 5.8 0 10-3.8 10-8.9S16.8 2.5 11 2.5Z"/>
    <path fill="#93c5fd" d="M23.5 0c-4.77 0-8.65 3.52-8.65 7.85 0 2.43 1.32 4.6 3.38 6L13.5 25l7.26-3.63c.45.08.91.11 1.38.11 4.77 0 8.65-3.52 8.65-7.85S28.27 0 23.5 0Z"/>
  </g>
  <text x="600" y="360" text-anchor="middle" fill="#ffffff" font-family="Georgia, Times New Roman, serif" font-size="56" font-weight="700">De boca a boca</text>
  <text x="600" y="430" text-anchor="middle" fill="#bfdbfe" font-family="system-ui, Segoe UI, sans-serif" font-size="28">Profesionales de confianza en CABA</text>
</svg>`;

  const ogPng = await sharp(Buffer.from(ogSvg)).resize(1200, 630).png().toBuffer();
  fs.writeFileSync(path.join(root, "app", "opengraph-image.png"), ogPng);
  fs.writeFileSync(path.join(root, "app", "twitter-image.png"), ogPng);
  console.log("[icons] app/opengraph-image.png, app/twitter-image.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
