// Shrinks src/shared/illustration-markup.ts (the hero artwork generated from
// Figma) without changing how it draws: path data is rounded and compacted
// (optimise-svg.mjs), numbers lose trailing zeros, and the inline styles that
// repeat on every layer become short classes styled in illustration.module.css.
// Run after regenerating the markup from Figma: node scripts/optimise-hero.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { compactPath } from "./optimise-svg.mjs";

const file = new URL("../src/shared/illustration-markup.ts", import.meta.url);
const source = readFileSync(file, "utf8");
const [, header, markup] = /^([\s\S]*?export const illustrationMarkup =\s*)'([^']*)';\s*$/.exec(source) ?? [];
if (!markup) throw new Error("illustration-markup.ts isn't in the expected shape");

// Repeated layer styles -> classes (see illustration.module.css).
const CLASSES = [
  // Every layer's <svg> fills its box.
  [/<svg ([^>]*?) ?style="position:absolute;inset:0;width:100%;height:100%;display:block"/g, "<svg $1"],
  [/ overflow="visible"/g, ""],
  // Wrappers (animated layers among them) that fill their box.
  [/ style="position:relative;width:100%;height:100%"/g, ' class="fill"'],
  [/ class="(m m\d+)" class="fill"/g, ' class="$1 fill"'],
  [/ class="fill" class="(m m\d+)"/g, ' class="$1 fill"'],
  // Mirrored layers.
  [
    / style="(?:transform:scaleX\(-1\);flex:none;height:100cqh;width:100cqw|flex:none;height:100cqh;transform:scaleX\(-1\);width:100cqw)"/g,
    ' class="flip"',
  ],
  // Centring boxes around mirrored layers; their inset stays inline.
  [
    / style="position:absolute;display:flex;inset:([^;"]*);align-items:center;justify-content:center;container-type:size"/g,
    ' class="centre" style="inset:$1"',
  ],
];

let out = markup;
for (const [pattern, replacement] of CLASSES) out = out.replace(pattern, replacement);
out = out
  .replace(/ d="([^"]*)"/g, (_all, d) => ` d="${compactPath(d).d}"`)
  // 77.000px -> 77px, 0.50% -> 0.5%
  .replace(/(\d+)\.(\d*?)0+(?=px|%|cq|[\s"),;])/g, (_all, int, frac) => (frac ? `${int}.${frac}` : int))
  .replace(/ fill="(#[0-9A-Fa-f]{6})"/g, (_all, hex) => {
    const h = hex.toLowerCase();
    return ` fill="${h[1] === h[2] && h[3] === h[4] && h[5] === h[6] ? `#${h[1]}${h[3]}${h[5]}` : h}"`;
  });

writeFileSync(file, `${header}'${out}';\n`);
console.log(markup.length, "->", out.length);
