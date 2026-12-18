// Renders public/icons/icon.svg into the PNG sizes iOS/Android PWAs need.
// Usage: npm run icons   (uses the Playwright Chromium already in devDependencies)
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../public/icons/icon.svg", import.meta.url), "utf8");
const targets = [
  { file: "icon-192.png", size: 192, pad: 0 },
  { file: "icon-512.png", size: 512, pad: 0 },
  { file: "apple-touch-icon.png", size: 180, pad: 0, square: true },
  { file: "icon-maskable-512.png", size: 512, pad: 0.12, square: true },
];
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const page = await browser.newPage();
for (const t of targets) {
  const inner = Math.round(t.size * (1 - t.pad * 2));
  const svgSized = svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `);
  const body = t.square ? svgSized.replace(/rx="112"/, 'rx="0"') : svgSized;
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<html><body style="margin:0;display:grid;place-items:center;width:${t.size}px;height:${t.size}px;background:${t.square ? "#4A2036" : "transparent"}">${body}</body></html>`,
  );
  await page.screenshot({ path: `public/icons/${t.file}`, omitBackground: !t.square });
  console.log("wrote", t.file);
}
await browser.close();
