"use client";

import { useSyncExternalStore, type ReactNode } from "react";

// Saved events and activities live in this browser only (there are no parent
// accounts yet). Their ids never clash, so one list holds both.
const KEY = "bloom-saved-events";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function toggle(id: string) {
  const saved = new Set(read());
  if (!saved.delete(id)) saved.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...saved]));
  } catch {
    // Storage blocked: the button simply doesn't stay pressed.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};

export function SaveButton({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const saved = useSyncExternalStore(
    subscribe,
    () => read().includes(id),
    () => false,
  );
  return (
    <button
      type="button"
      className={className}
      aria-pressed={saved}
      aria-label={`${saved ? "Saved" : "Save"} ${title}`}
      title={saved ? "Saved" : "Save"}
      onClick={() => toggle(id)}
    >
      {children}
    </button>
  );
}
