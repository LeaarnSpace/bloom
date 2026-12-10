import {
  SelectField as KitSelectField,
  TextAreaField as KitTextAreaField,
  TextField as KitTextField,
} from "@bloom/app-ui";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import s from "./Field.module.css";

// The shared fields, compact. The control's id is "field-<name>" unless given,
// so pages and tests can point at it.
interface FieldProps {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  id?: string;
}

type Native<T> = Omit<T, "name" | "id" | "className">;

export function TextField({ id, ...props }: FieldProps & Native<InputHTMLAttributes<HTMLInputElement>>) {
  return <KitTextField density="compact" id={id ?? `field-${props.name}`} {...props} />;
}

export function TextArea({ id, ...props }: FieldProps & Native<TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  return <KitTextAreaField density="compact" id={id ?? `field-${props.name}`} {...props} />;
}

export function SelectField({ id, ...props }: FieldProps & Native<SelectHTMLAttributes<HTMLSelectElement>>) {
  return <KitSelectField density="compact" id={id ?? `field-${props.name}`} {...props} />;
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
