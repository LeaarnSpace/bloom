import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import s from "./Field.module.css";

interface FieldProps {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  id?: string;
}

// Label, hint and error wired to the control by id, so screen readers read the
// hint and the error with the field.
function Field({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={s.error}>
          {error}
        </p>
      )}
    </div>
  );
}

function controlProps({ id, name, hint, error }: FieldProps) {
  const fieldId = id ?? `field-${name}`;
  const describedBy = [hint && `${fieldId}-hint`, error && `${fieldId}-error`].filter(Boolean).join(" ");
  return {
    fieldId,
    attrs: {
      id: fieldId,
      name,
      className: s.control,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
    },
  };
}

type Native<T> = Omit<T, "name" | "id" | "className">;

export function TextField({
  label,
  hint,
  error,
  ...props
}: FieldProps & Native<InputHTMLAttributes<HTMLInputElement>>) {
  const { fieldId, attrs } = controlProps({ label, hint, error, ...props });
  return (
    <Field id={fieldId} name={props.name} label={label} hint={hint} error={error}>
      <input {...props} {...attrs} />
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  ...props
}: FieldProps & Native<TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  const { fieldId, attrs } = controlProps({ label, hint, error, ...props });
  return (
    <Field id={fieldId} name={props.name} label={label} hint={hint} error={error}>
      <textarea {...props} {...attrs} />
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  children,
  ...props
}: FieldProps & Native<SelectHTMLAttributes<HTMLSelectElement>>) {
  const { fieldId, attrs } = controlProps({ label, hint, error, ...props });
  return (
    <Field id={fieldId} name={props.name} label={label} hint={hint} error={error}>
      <select {...props} {...attrs}>
        {children}
      </select>
    </Field>
  );
}

export function Checkbox({
  label,
  ...props
}: { label: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={s.check}>
      <input type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
}

export interface Choice {
  value: string;
  label: string;
}

// A set of checkboxes or radios under one legend; the error is tied to the fieldset.
export function ChoiceGroup({
  name,
  legend,
  type,
  options,
  defaultValue = [],
  hint,
  error,
}: {
  name: string;
  legend: ReactNode;
  type: "checkbox" | "radio";
  options: Choice[];
  defaultValue?: string[];
  hint?: ReactNode;
  error?: string;
}) {
  const id = `field-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <fieldset className={s.group} aria-describedby={describedBy || undefined} aria-invalid={error ? true : undefined}>
      <legend className={s.label}>{legend}</legend>
      <div className={s.choices}>
        {options.map((o) => (
          <label key={o.value} className={s.check}>
            <input type={type} name={name} value={o.value} defaultChecked={defaultValue.includes(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${id}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={s.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
