import s from "./cursor-glow.module.css";

// A soft light that follows the mouse across its parent while its hover group
// (see hover-group.ts) is hovered. Glow from the "Sleepy Kitty Cards" reference
// (user request, 2026-11-19).
//
// Place it as a child of the element to light up; that element needs
// position: relative and isolation: isolate, so the glow sits above its
// background and below its content. The position comes from --glow-x / --glow-y
// on that element (TiltCard sets them as the mouse moves). Tune it with
// --glow-color (an "r g b" triplet) and --glow-strength (peak opacity).
export function CursorGlow() {
  return <span className={s.glow} aria-hidden="true" />;
}
