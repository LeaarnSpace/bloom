// A small SVGO-style optimiser for Bloom's own drawings (svgo isn't a
// dependency). It only does changes that can't alter the picture:
//  - path data rounded to 2 decimals (0.005px at most) and written compactly,
//    each command in whichever of absolute/relative form is shorter;
//  - other numbers rounded the same way, colours lowercased and shortened;
//  - Figma's empty wrapper groups (<g> with no attributes) unwrapped;
//  - neighbouring paths with identical attributes merged into one, but only
//    when their bounds don't overlap (so winding and paint order can't change).
// Elements with a class (animated parts) or an id (referenced) are never
// merged or unwrapped.

const PRECISION = 2;
const SCALE = 10 ** PRECISION;
const NUMERIC_ATTRS = new Set(["x", "y", "width", "height", "cx", "cy", "r", "rx", "ry", "stroke-width", "opacity"]);
// Arcs aren't supported (Figma's exports have none); parsing one throws.
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };

/** Optimises a whole SVG document or fragment (no comments, text or CDATA). */
export function optimiseSvg(svg) {
  const root = parse(svg);
  transform(root);
  return root.children.map(serialise).join("");
}

/** Rounds and compacts one path's `d`. Also returns its bounds (control-point hull). */
export function compactPath(d) {
  const segments = absolute(d);
  let out = "";
  let last = "";
  let cur = [0, 0];
  let start = [0, 0];
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { cmd, args } of segments) {
    // Work in whole units of the rounding grid so relative values stay exact.
    const abs = args.map((v) => Math.round(v * SCALE));
    const rel = relative(cmd, abs, cur);
    const absText = numbers(abs);
    const relText = numbers(rel);
    const letter = relText.length < absText.length ? cmd.toLowerCase() : cmd;
    const text = letter === cmd ? absText : relText;
    // A repeated command can drop its letter (but never after a moveto, where
    // the repeat would mean lineto).
    const sameAsLast = letter === last && cmd !== "M" && cmd !== "Z";
    if (sameAsLast) out += join(out, text);
    else out += letter + text;
    last = letter;
    // Track where the pen ends up, and the hull of every point touched.
    const points = pointsOf(cmd, abs, cur);
    for (const [x, y] of points) {
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
    if (cmd === "M") start = [abs[0], abs[1]];
    if (cmd === "Z") cur = start;
    else if (cmd === "H") cur = [abs[0], cur[1]];
    else if (cmd === "V") cur = [cur[0], abs[0]];
    else cur = [abs[abs.length - 2], abs[abs.length - 1]];
  }
  return { d: out, box: box.map((v) => v / SCALE) };
}

// Parses `d` into absolute segments (exact, before any rounding).
function absolute(d) {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const segments = [];
  let i = 0;
  let cmd = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === "M") cmd = "L";
    else if (cmd === "m") cmd = "l";
    const upper = cmd.toUpperCase();
    const isRel = cmd !== upper;
    const n = ARGS[upper];
    if (n === undefined) throw new Error(`Unknown path command ${cmd}`);
    const args = tokens.slice(i, i + n).map(Number);
    i += n;
    if (isRel) {
      if (upper === "H") args[0] += x;
      else if (upper === "V") args[0] += y;
      else for (let k = 0; k < n; k += 2) ((args[k] += x), (args[k + 1] += y));
    }
    segments.push({ cmd: upper, args });
    if (upper === "Z") ((x = sx), (y = sy));
    else if (upper === "H") x = args[0];
    else if (upper === "V") y = args[0];
    else ((x = args[n - 2]), (y = args[n - 1]));
    if (upper === "M") ((sx = x), (sy = y));
    if (upper === "Z" && i < tokens.length && !/[a-zA-Z]/.test(tokens[i])) throw new Error("Numbers after Z");
  }
  return segments;
}

function relative(cmd, abs, [x, y]) {
  if (cmd === "Z") return [];
  if (cmd === "H") return [abs[0] - x];
  if (cmd === "V") return [abs[0] - y];
  return abs.map((v, i) => v - (i % 2 ? y : x));
}

function pointsOf(cmd, abs, cur) {
  if (cmd === "Z") return [];
  if (cmd === "H") return [[abs[0], cur[1]]];
  if (cmd === "V") return [[cur[0], abs[0]]];
  const points = [];
  for (let k = 0; k < abs.length; k += 2) points.push([abs[k], abs[k + 1]]);
  return points;
}

// Writes a command's numbers with the fewest separators.
function numbers(values) {
  let text = "";
  for (const v of values) text += text ? join(text, num(v)) : num(v);
  return text;
}

// The separator a number needs after `before`: none before a minus sign, or
// before ".5" when the previous number already has a decimal point.
function join(before, s) {
  if (s.startsWith("-")) return s;
  const prev = /-?[\d.]+$/.exec(before)?.[0] ?? "";
  if (s.startsWith(".") && prev.includes(".")) return s;
  return /[a-zA-Z]$/.test(before) ? s : ` ${s}`;
}

// A value in grid units as the shortest decimal ("0.5" -> ".5", "-0.5" -> "-.5").
function num(units) {
  const s = (units / SCALE).toFixed(PRECISION).replace(/\.?0+$/, "");
  return (s === "-0" ? "0" : s).replace(/^(-?)0\./, "$1.");
}

// --- Tiny XML tree -----------------------------------------------------------

function parse(svg) {
  const root = { name: "#root", attrs: [], children: [] };
  const stack = [root];
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(svg))) {
    const [, close, name, attrText, selfClose, text] = m;
    if (text !== undefined) {
      if (text.trim()) throw new Error(`Unexpected text in SVG: ${text.slice(0, 40)}`);
      continue;
    }
    if (close) {
      const node = stack.pop();
      if (node.name !== name) throw new Error(`Mismatched </${name}>`);
      continue;
    }
    const attrs = [...attrText.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]);
    const node = { name, attrs, children: [] };
    stack.at(-1).children.push(node);
    if (!selfClose) stack.push(node);
  }
  if (stack.length !== 1) throw new Error("Unclosed SVG element");
  return root;
}

function transform(node) {
  for (const child of node.children) transform(child);
  for (const child of node.children) child.attrs = child.attrs.map(([k, v]) => [k, attrValue(child, k, v)]);
  // Unwrap plain groups.
  node.children = node.children.flatMap((child) =>
    child.name === "g" && child.attrs.length === 0 ? child.children : [child],
  );
  node.children = mergePaths(node.children);
}

function attrValue(node, key, value) {
  if (key === "d" && node.name === "path") {
    const { d, box } = compactPath(value);
    if (d[0] !== "M") throw new Error("Path must start with a moveto");
    node.box = box;
    return d;
  }
  if (NUMERIC_ATTRS.has(key) && /^-?[\d.]+$/.test(value)) return num(Math.round(Number(value) * SCALE));
  if ((key === "fill" || key === "stroke") && /^#[0-9a-fA-F]{6}$/.test(value)) {
    const hex = value.toLowerCase();
    return hex[1] === hex[2] && hex[3] === hex[4] && hex[5] === hex[6] ? `#${hex[1]}${hex[3]}${hex[5]}` : hex;
  }
  return value;
}

function mergePaths(children) {
  const out = [];
  for (const child of children) {
    const prev = out.at(-1);
    if (prev && mergeable(prev, child)) {
      // compactPath always starts with an absolute M, so the paths simply join.
      prev.attrs = prev.attrs.map(([k, v]) => [k, k === "d" ? v + attr(child, "d") : v]);
      prev.box = [
        Math.min(prev.box[0], child.box[0]),
        Math.min(prev.box[1], child.box[1]),
        Math.max(prev.box[2], child.box[2]),
        Math.max(prev.box[3], child.box[3]),
      ];
    } else out.push(child);
  }
  return out;
}

const attr = (node, key) => node.attrs.find(([k]) => k === key)?.[1];

function mergeable(a, b) {
  if (a.name !== "path" || b.name !== "path" || a.children.length || b.children.length) return false;
  const plain = (n) => n.attrs.every(([k]) => ["d", "fill", "fill-rule", "clip-rule"].includes(k));
  if (!plain(a) || !plain(b)) return false;
  const others = (n) => JSON.stringify(n.attrs.filter(([k]) => k !== "d"));
  if (others(a) !== others(b)) return false;
  // Bounds apart: neither can cover the other.
  return a.box[2] < b.box[0] || b.box[2] < a.box[0] || a.box[3] < b.box[1] || b.box[3] < a.box[1];
}

function serialise(node) {
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${v}"`).join("");
  if (!node.children.length) return `<${node.name}${attrs}/>`;
  return `<${node.name}${attrs}>${node.children.map(serialise).join("")}</${node.name}>`;
}
