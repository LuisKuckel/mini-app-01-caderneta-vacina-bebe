// Gera os PNGs do PWA a partir de public/icon.svg durante o build.
// Os PNGs são binários e não vão para o Git; a Vercel os gera a cada deploy.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const svg = readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8");
mkdirSync(new URL("../public/icons", import.meta.url), { recursive: true });

function render(source, size, out) {
  const png = new Resvg(source, { fitTo: { mode: "width", value: size } }).render().asPng();
  writeFileSync(new URL(`../public/icons/${out}`, import.meta.url), png);
  console.log(`icon ${out} (${size}px)`);
}

render(svg, 192, "icon-192.png");
render(svg, 512, "icon-512.png");
render(svg, 180, "apple-touch-icon.png");

// Maskable: mesmo desenho com margem de segurança (fundo cheio até a borda).
const maskable = svg
  .replace('rx="112"', 'rx="0"')
  .replace("</svg>", "")
  .replace(/<rect width="512" height="512"[^/]*\/>/, (rect) =>
    `${rect}<g transform="translate(56 56) scale(0.78)">`)
  + "</g></svg>";
render(maskable, 512, "icon-maskable-512.png");
