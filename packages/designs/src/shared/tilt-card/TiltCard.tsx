"use client";

import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { hoverGroup } from "../hover-group";
import s from "./tilt-card.module.css";

const cx = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ");

type TiltCardProps = Omit<ComponentProps<"article">, "children"> & {
  /** The design's card styles (size, padding, border, background); these tilt. */
  faceClassName: string | undefined;
  children: ReactNode;
};

// A card that leans towards the mouse, from the "Sleepy Kitty Cards" reference
// (user request, 2026-11-19): the side under the cursor dips away, up to the
// angle in tilt-card.module.css at the edges, and it eases back when the mouse
// leaves.
//
// The <article> stays still and is the hover group (see hover-group.ts), so the
// hover area doesn't change as the card leans and the edges don't flicker. The
// face inside carries the design's card styles and does the tilting. Extra
// props (such as the scroll reveal) go on the <article>.
export function TiltCard({ faceClassName, className, children, ...rest }: TiltCardProps) {
  const sceneRef = useRef<HTMLElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const face = faceRef.current;
    if (!scene || !face) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    // At most one style write per frame. The CSS transition smooths the motion.
    const write = () => {
      frame = 0;
      face.style.setProperty("--tilt-x", x.toFixed(3));
      face.style.setProperty("--tilt-y", y.toFixed(3));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(write);
    };
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = scene.getBoundingClientRect();
      // -1 at the left/top edge, 1 at the right/bottom edge.
      x = clamp(((event.clientX - box.left) / box.width) * 2 - 1);
      y = clamp(((event.clientY - box.top) / box.height) * 2 - 1);
      schedule();
    };
    const leave = () => {
      x = 0;
      y = 0;
      schedule();
    };

    scene.addEventListener("pointerenter", move);
    scene.addEventListener("pointermove", move);
    scene.addEventListener("pointerleave", leave);
    return () => {
      scene.removeEventListener("pointerenter", move);
      scene.removeEventListener("pointermove", move);
      scene.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <article ref={sceneRef} {...rest} {...hoverGroup} className={cx(s.scene, className)}>
      <div ref={faceRef} className={cx(s.face, faceClassName)}>
        {children}
      </div>
    </article>
  );
}
