// What a server action used with useActionState hands back to its form.
// `values` refills the fields, since React resets a form after its action runs.
// A field sent more than once (checkboxes) is joined with commas.
export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  // Counts failed submits. Forms use it as a React key: React resets a form
  // after its action, and <select>s don't pick up new default values on reset,
  // so the fields are remounted with `values` instead.
  attempt?: number;
}

export const initialFormState: FormState = {};

export function failure(previous: FormState, next: Omit<FormState, "attempt">): FormState {
  return { ...next, attempt: (previous.attempt ?? 0) + 1 };
}

export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value !== "string" || key.startsWith("$")) continue;
    values[key] = key in values ? `${values[key]},${value}` : value;
  }
  return values;
}

export function text(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}
