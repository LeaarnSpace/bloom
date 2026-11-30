import type { InputHTMLAttributes, ReactNode } from "react";
import { Icon } from "../icons/Icon";
import s from "./Choice.module.css";

// Native radios/checkboxes styled as Figma's chips and option cards, so the
// forms work without JavaScript and stay keyboard accessible.

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children">;

// Figma "Chip" toggle (439:9867 ages, days): white capsule, dark when selected.
export function ChipOption({ multiple, children, ...input }: InputProps & { multiple?: boolean; children: ReactNode }) {
  return (
    <label className={s.chip}>
      <input type={multiple ? "checkbox" : "radio"} className={s.hiddenInput} {...input} />
      <span className={s.chipFace}>{children}</span>
    </label>
  );
}

// Figma radio option card (439:9867 format, 439:9952 schedule type).
export function OptionCard({
  title,
  description,
  ...input
}: InputProps & { title: ReactNode; description?: ReactNode }) {
  return (
    <label className={s.option}>
      <input type="radio" className={s.hiddenInput} {...input} />
      <span className={s.optionFace}>
        <span className={s.radio} aria-hidden="true" />
        <span className={s.optionText}>
          <span className={s.optionTitle}>{title}</span>
          {description && <span className={s.optionDesc}>{description}</span>}
        </span>
      </span>
    </label>
  );
}

// Group wrapper with a field-style legend; errors are announced via the legend.
export function ChoiceGroup({
  legend,
  hint,
  error,
  layout = "chips",
  children,
}: {
  legend: ReactNode;
  hint?: ReactNode;
  error?: string;
  layout?: "chips" | "cards" | "cardsRow";
  children: ReactNode;
}) {
  return (
    <fieldset className={s.group} aria-invalid={error ? true : undefined}>
      <legend className={s.legend}>{legend}</legend>
      <div className={s[layout]}>{children}</div>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {hint && <p className={s.hint}>{hint}</p>}
    </fieldset>
  );
}

// Figma upload zone: dashed tile with "＋ label". A real file input sits on top
// so clicking or dropping a file works natively.
export function UploadZone({ label, hint, ...input }: InputProps & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={s.upload}>
      <input type="file" className={s.uploadInput} {...input} />
      <span className={s.uploadLabel}>
        <span className={s.uploadPlus} aria-hidden="true">
          <Icon name="plus" size={16} strokeWidth={1.6} />
        </span>
        {label}
      </span>
      {hint && <span className={s.uploadHint}>{hint}</span>}
    </label>
  );
}

// A stored file shown as a row with optional actions ("lifeguard-cert.pdf").
export function FileRow({ name, meta, actions }: { name: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={s.fileRow}>
      <Icon name="file" className={s.fileIcon} />
      <span className={s.fileText}>
        <span className={s.fileName}>{name}</span>
        {meta && <span className={s.fileMeta}>{meta}</span>}
      </span>
      {actions && <span className={s.fileActions}>{actions}</span>}
    </div>
  );
}
