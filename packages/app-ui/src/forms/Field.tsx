import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cx } from "@bloom/core";
import s from "./Field.module.css";

// Figma "Field", "Check dropdown" and "Textarea": a 10px uppercase label over a
// 52px filled control. Hints and errors are tied to the control with
// aria-describedby so screen readers announce them. "compact" is the back
// office's denser field: 44px control, hint above the error, a drawn chevron.

export type FieldDensity = "regular" | "compact";

interface FieldFrameProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  // Fixed id for the control (otherwise generated).
  id?: string;
  density?: FieldDensity;
  children: (control: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

export function FieldFrame({ label, hint, error, className, id: fixedId, density, children }: FieldFrameProps) {
  const generatedId = useId();
  const id = fixedId ?? generatedId;
  const compact = density === "compact";
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = (compact ? [hintId, errorId] : [errorId, hintId]).filter(Boolean).join(" ") || undefined;
  const hintText = hint && (
    <p id={hintId} className={s.hint}>
      {hint}
    </p>
  );
  return (
    <div className={cx(s.field, compact && s.compact, className)}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {compact && hintText}
      {error && (
        <p id={errorId} className={s.error}>
          {error}
        </p>
      )}
      {!compact && hintText}
    </div>
  );
}

interface CommonProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  density?: FieldDensity;
}

export function TextField({
  label,
  hint,
  error,
  className,
  density,
  id,
  ...input
}: CommonProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} id={id} density={density}>
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          className={s.control}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          {...input}
        />
      )}
    </FieldFrame>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className,
  density,
  id,
  // Compact fields keep the browser's default and grow from a minimum height.
  rows = density === "compact" ? undefined : 5,
  ...textarea
}: CommonProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} id={id} density={density}>
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          rows={rows}
          className={`${s.control} ${s.textarea}`}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          {...textarea}
        />
      )}
    </FieldFrame>
  );
}

export type SelectOption = string | { value: string; label: string };
export type SelectOptions = SelectOption[] | { group: string; options: SelectOption[] }[];

function Options({ options }: { options: SelectOption[] }) {
  return options.map((o) => {
    const { value, label } = typeof o === "string" ? { value: o, label: o } : o;
    return (
      <option key={value} value={value}>
        {label}
      </option>
    );
  });
}

// Options come from `options`, or as <option> children.
export function SelectField({
  label,
  hint,
  error,
  className,
  density,
  id,
  options,
  placeholder,
  children,
  ...select
}: CommonProps & SelectHTMLAttributes<HTMLSelectElement> & { options?: SelectOptions; placeholder?: string }) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} id={id} density={density}>
      {({ id, describedBy, invalid }) => (
        <span className={s.selectWrap}>
          <select
            id={id}
            className={`${s.control} ${s.select}`}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            {...select}
          >
            {placeholder !== undefined && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options?.map((o) =>
              typeof o === "object" && "group" in o ? (
                <optgroup key={o.group} label={o.group}>
                  <Options options={o.options} />
                </optgroup>
              ) : (
                <Options key={typeof o === "string" ? o : o.value} options={[o]} />
              ),
            )}
            {children}
          </select>
          {density !== "compact" && (
            <span className={s.caret} aria-hidden="true">
              ▾
            </span>
          )}
        </span>
      )}
    </FieldFrame>
  );
}

// Side-by-side fields (two or three columns); stacks on narrow screens.
export function FieldRow({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return <div className={`${s.row} ${columns === 3 ? s.row3 : ""}`}>{children}</div>;
}

// Small uppercase heading inside a form ("CONTACT DETAILS", "LOCATION").
export function FormSectionLabel({ children, as: Tag = "h2" }: { children: ReactNode; as?: "h2" | "h3" | "p" }) {
  return <Tag className={s.sectionLabel}>{children}</Tag>;
}

export function FormHint({ children }: { children: ReactNode }) {
  return <p className={s.formHint}>{children}</p>;
}
