import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import s from "./Field.module.css";

// Figma "Field", "Check dropdown" and "Textarea": a 10px uppercase label over a
// 52px filled control. Hints and errors are tied to the control with
// aria-describedby so screen readers announce them.

interface FieldFrameProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: (control: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

export function FieldFrame({ label, hint, error, className, children }: FieldFrameProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={[s.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {error && (
        <p id={errorId} className={s.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={s.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface CommonProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
}

export function TextField({
  label,
  hint,
  error,
  className,
  ...input
}: CommonProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className}>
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
  rows = 5,
  ...textarea
}: CommonProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className}>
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

export function SelectField({
  label,
  hint,
  error,
  className,
  options,
  placeholder,
  ...select
}: CommonProps & SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOptions; placeholder?: string }) {
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className}>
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
            {options.map((o) =>
              typeof o === "object" && "group" in o ? (
                <optgroup key={o.group} label={o.group}>
                  <Options options={o.options} />
                </optgroup>
              ) : (
                <Options key={typeof o === "string" ? o : o.value} options={[o]} />
              ),
            )}
          </select>
          <span className={s.caret} aria-hidden="true">
            ▾
          </span>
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
