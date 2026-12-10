// Reading server-action form posts, the same way in every app.

/** What a server action used with useActionState hands back to its form. */
export interface FormState {
  // One message per field, keyed by the field's name.
  errors?: Record<string, string>;
  // A form-level problem, shown above the fields or the actions.
  message?: string;
  // What was typed, to refill the form (React resets it after the action runs).
  values?: Record<string, string>;
  // Counts failed submits. Forms that use it as a React key remount their
  // fields with `values` (selects don't pick up new defaults on reset).
  attempt?: number;
  // Set when an action succeeded without navigating ("All changes saved").
  savedAt?: number;
}

export const initialFormState: FormState = {};

/** A failed submit: `next` plus the bumped attempt count. */
export function formFailure(previous: FormState, next: Omit<FormState, "attempt">): FormState {
  return { ...next, attempt: (previous.attempt ?? 0) + 1 };
}

/** One text field, trimmed; "" when missing. */
export function formText(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
}

/** Every value of a repeated field (checkboxes), trimmed, blanks dropped. */
export function formTexts(form: FormData, name: string): string[] {
  return form
    .getAll(name)
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);
}

/** An uploaded file, or null when none was picked. */
export function formFile(form: FormData, name: string): File | null {
  const v = form.get(name);
  return v instanceof File && v.size > 0 ? v : null;
}

/** Plain string values (files and React's "$" fields skipped), for refilling a form. Repeats are joined with commas. */
export function formValues(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form) {
    if (typeof value !== "string" || key.startsWith("$")) continue;
    out[key] = key in out ? `${out[key]},${value}` : value;
  }
  return out;
}

/** The option that matches `value`, or undefined. */
export function oneOf<T extends string>(options: readonly T[], value: string): T | undefined {
  return options.find((o) => o === value);
}
