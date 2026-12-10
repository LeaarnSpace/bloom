// Turns each illustration's SVG (exported from Figma, Bloom homepage node
// 2576:53971) into <key>.min.svg, the optimised file CategoryCard serves (as a
// cached static file, inlined in the browser so its parts can move: LiveArt).
// Run after changing an SVG: node src/clean/art/build.mjs
//
// Layer ids from Figma ("Vector_12") are dropped; ids that the drawing refers
// to (clip paths, gradients) are kept, prefixed with the key so two drawings on
// one page never clash. Parts that animate are wrapped in <g class="…"> in the
// SVG; their keyframes live in <key>.module.css.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { optimiseSvg } from "../../../scripts/optimise-svg.mjs";

const here = dirname(fileURLToPath(import.meta.url));
for (const file of readdirSync(here).filter((f) => f.endsWith(".svg") && !f.endsWith(".min.svg"))) {
  const key = file.slice(0, -4);
  let svg = readFileSync(join(here, file), "utf8");
  const used = new Set([...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]));
  svg = svg.replace(/\s(id)="([^"]*)"/g, (all, _attr, id) => (used.has(id) ? ` id="${key}-${id}"` : ""));
  svg = svg
    .replace(/url\(#([^)]+)\)/g, (_all, id) => `url(#${key}-${id})`)
    .replace(/href="#([^"]+)"/g, (_all, id) => `href="#${key}-${id}"`);
  svg = optimiseSvg(svg.replace(/>\s+</g, "><").trim());
  writeFileSync(join(here, `${key}.min.svg`), `${svg}\n`);
  console.log(key, svg.length);
}
