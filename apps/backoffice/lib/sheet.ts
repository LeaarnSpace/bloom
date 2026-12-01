import { inflateRawSync } from "node:zlib";

// Reads the first sheet of an .xlsx file, or a .csv file, as rows of text
// cells. Just enough of each format for an events import: no styles, no
// formulas (their last saved value is read), no extra dependency.

export type Sheet = string[][];

const MAX_UNZIPPED = 20 * 1024 * 1024;

export function readSheet(name: string, bytes: Buffer): Sheet {
  if (/\.csv$/i.test(name)) return readCsv(bytes.toString("utf8").replace(/^﻿/, ""));
  if (/\.xlsx$/i.test(name)) return readXlsx(bytes);
  throw new SheetError("Upload an .xlsx or .csv file.");
}

export class SheetError extends Error {}

// ---- CSV (RFC 4180: quoted fields, "" for a quote, newlines inside quotes)

function readCsv(text: string): Sheet {
  const rows: Sheet = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') ((cell += '"'), i++);
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      (row.push(cell), rows.push(row), (row = []), (cell = ""));
    } else cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  return rows;
}

// ---- XLSX: a zip of XML files

function unzip(bytes: Buffer): Map<string, () => string> {
  // End of central directory: the last "PK\5\6" record.
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new SheetError("This file isn’t a readable .xlsx. Save it again from Excel or Google Sheets.");
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);
  const files = new Map<string, () => string>();
  for (let n = 0; n < count; n++) {
    if (bytes.readUInt32LE(at) !== 0x02014b50) break;
    const method = bytes.readUInt16LE(at + 10);
    const size = bytes.readUInt32LE(at + 20);
    const nameLength = bytes.readUInt16LE(at + 28);
    const extraLength = bytes.readUInt16LE(at + 30);
    const commentLength = bytes.readUInt16LE(at + 32);
    const local = bytes.readUInt32LE(at + 42);
    const name = bytes.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + extraLength + commentLength;
    files.set(name, () => {
      const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
      const data = bytes.subarray(start, start + size);
      if (method === 0) return data.toString("utf8");
      if (method === 8) return inflateRawSync(data, { maxOutputLength: MAX_UNZIPPED }).toString("utf8");
      throw new SheetError(
        "This .xlsx uses a compression Bloom can’t read. Save it again from Excel or Google Sheets.",
      );
    });
  }
  return files;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === "#"
      ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      : (ENTITIES[e] ?? m),
  );
// All the <t> text inside a string item or inline string (rich text has several).
const textOf = (xml: string) =>
  [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decode(m[1] ?? "")).join("");
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

function firstSheetPath(files: Map<string, () => string>): string {
  const workbook = files.get("xl/workbook.xml")?.();
  const rels = files.get("xl/_rels/workbook.xml.rels")?.();
  const sheetTag = workbook?.match(/<sheet\s[^>]*>/)?.[0];
  const id = sheetTag && attr(sheetTag, "r:id");
  const rel = id && rels?.match(new RegExp(`<Relationship\\s[^>]*Id="${id}"[^>]*>`))?.[0];
  const target = rel && attr(rel, "Target");
  if (!target) return "xl/worksheets/sheet1.xml";
  return target.startsWith("/") ? target.slice(1) : `xl/${target}`;
}

// "AB12" → 27 (0-based column).
function columnIndex(ref: string): number {
  let n = 0;
  for (const ch of ref.match(/^[A-Z]+/)?.[0] ?? "A") n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

function readXlsx(bytes: Buffer): Sheet {
  const files = unzip(bytes);
  const shared = [...(files.get("xl/sharedStrings.xml")?.() ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    textOf(m[1] ?? ""),
  );
  const sheet = files.get(firstSheetPath(files))?.();
  if (!sheet) throw new SheetError("This .xlsx has no sheet in it.");
  const rows: Sheet = [];
  for (const [, rowTag = "", rowXml = ""] of sheet.matchAll(/(<row\b[^>]*)>([\s\S]*?)<\/row>/g)) {
    // Keep spreadsheet row numbers: empty rows aren't written to the file.
    const number = Number(attr(rowTag, "r"));
    while (number && rows.length < number - 1) rows.push([]);
    const row: string[] = [];
    for (const [, tag = "", body = ""] of rowXml.matchAll(/(<c\b[^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const type = attr(tag, "t");
      const raw = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const value =
        type === "s"
          ? (shared[Number(raw)] ?? "")
          : type === "inlineStr"
            ? textOf(body)
            : type === "b"
              ? raw === "1"
                ? "yes"
                : "no"
              : decode(raw ?? "");
      const ref = attr(tag, "r");
      const index = ref ? columnIndex(ref) : row.length;
      while (row.length < index) row.push("");
      row[index] = value;
    }
    rows.push(row);
  }
  return rows;
}
