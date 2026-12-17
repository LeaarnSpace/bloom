import { cx } from "@bloom/core";
import s from "./ActionStatus.module.css";

// What a small inline form says beside its button after saving: green when it
// went through ("Saved"), red with the reason when it didn't, empty before.
// Always rendered so screen readers announce each change.
export function ActionStatus({
  error,
  done,
  errorClassName,
}: {
  error?: string;
  done?: string;
  /** Extra class while it shows an error, e.g. to wrap it onto its own line. */
  errorClassName?: string;
}) {
  return (
    <span role="status" className={error ? cx(s.error, errorClassName) : s.done}>
      {error ?? done ?? ""}
    </span>
  );
}
