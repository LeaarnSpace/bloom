import s from "./Display.module.css";

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

// Initials sizes from the frames: 44px header → 14px, 56 → 16, 72 → 20, 80 → 22.
const FONT: Record<number, number> = { 40: 14, 44: 14, 48: 16, 56: 16, 72: 20, 80: 22 };

// Initials circle (header 44px, menu 48px, previews 56–80px).
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const font = FONT[size] ?? Math.round(size * 0.3);
  return (
    <span
      className={s.avatar}
      style={{ width: size / 16 + "rem", height: size / 16 + "rem", fontSize: font / 16 + "rem" }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
