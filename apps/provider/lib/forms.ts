// Server-action form state shared by the app's client forms. Values come back
// so a form re-renders with what was typed when validation fails.
export interface FormState {
  errors?: Record<string, string>;
  // A form-level problem (shown in an Alert above the actions).
  message?: string;
  values?: Record<string, string>;
  // Set when an action succeeded without navigating ("All changes saved").
  savedAt?: number;
}

export const initialFormState: FormState = {};

export function text(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
}

export function texts(form: FormData, name: string): string[] {
  return form
    .getAll(name)
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);
}

// Plain string values only (files are skipped), for re-filling a form.
export function valuesOf(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of form) if (typeof v === "string" && !k.startsWith("$")) out[k] = out[k] ? `${out[k]},${v}` : v;
  return out;
}

export function file(form: FormData, name: string): File | null {
  const v = form.get(name);
  return v instanceof File && v.size > 0 ? v : null;
}

export function isUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

// Accepts "bluewaveswim.ng" as well as a full URL.
export function normaliseUrl(value: string): string | null {
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return isUrl(withScheme) && withScheme.includes(".") ? withScheme : null;
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
