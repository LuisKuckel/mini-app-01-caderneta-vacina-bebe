// Gera os PNGs do PWA a partir de public/icon.svg durante o build.
// Os PNGs também ficam versionados em public/icons/; o build os regenera
// de forma idêntica a cada deploy na Vercel.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const svg = readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8");
mkdirSync(new URL("../public/icons", import.meta.url), { recursive: true });

function render(source, size, out) {
  const png = new Resvg(source, { fitTo: { mode: "width", value: size } }).render().asPng();
  writeFileSync(new URL(`../public/icons/${out}`, import.meta.url), png);
  console.log(`icon ${out} (${size}px)`);
  return png;
}

render(svg, 192, "icon-192.png");
render(svg, 512, "icon-512.png");
render(svg, 180, "apple-touch-icon.png");
const favicon32 = render(svg, 32, "favicon-32.png");
render(svg, 16, "favicon-16.png");

// favicon.ico (PNG embutido, formato ICO moderno)
const ico = Buffer.alloc(6 + 16 + favicon32.length);
ico.writeUInt16LE(0, 0); // reservado
ico.writeUInt16LE(1, 2); // tipo: ícone
ico.writeUInt16LE(1, 4); // 1 imagem
ico[6] = 32; // largura
ico[7] = 32; // altura
ico[8] = 0; // paleta
ico[9] = 0; // reservado
ico.writeUInt16LE(1, 10); // planos
ico.writeUInt16LE(32, 12); // bits por pixel
ico.writeUInt32LE(favicon32.length, 14); // tamanho da imagem
ico.writeUInt32LE(22, 18); // offset da imagem
favicon32.copy(ico, 22);
writeFileSync(new URL("../public/favicon.ico", import.meta.url), ico);
console.log("icon favicon.ico (32px)");

// Maskable: desenho reduzido para a zona segura (80% centrais),
// fundo em gradiente até a borda para o recorte do Android.
const maskable = svg
  .replace("</svg>", "")
  .replace(/<rect width="512" height="512"[^/]*\/>/, (rect) =>
    `${rect}<g transform="translate(51.2 51.2) scale(0.8)">`)
  + "</g></svg>";
render(maskable, 512, "icon-maskable-512.png");
