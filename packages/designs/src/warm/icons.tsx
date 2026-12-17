import s from "./styles.module.css";

// Inline SVG exported from Figma (Arrow up-right 30px).

export function ArrowUpRight() {
  return (
    <svg className={s.arrow} viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <path
        d="M8.75 21.25L21.25 8.75M21.25 21.25V8.75H8.75"
        stroke="#1E1E1E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
