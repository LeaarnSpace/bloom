import s from "./Spinner.module.css";

// A small turning ring for "working on it". Decorative: the busy control says
// so itself (aria-busy, or text like "Uploading…").
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <span
      className={[s.spinner, className].filter(Boolean).join(" ")}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}
