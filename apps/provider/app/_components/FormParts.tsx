import { Spinner } from "@bloom/app-ui";
import { initialFormState, type FormState } from "@bloom/core";
import { useActionState, useRef, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import { useFormVersion } from "./useFormVersion";
import f from "./formParts.module.css";

// Shared pieces of the profile and listing forms, where picking a file saves
// straight away.

export const DOC_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

// Crop frames for pictures (ImageCropField), in the shapes the site shows: a
// listing's cover and photos are 732 × 472 (its activity page), logos square.
// maxWidth covers the largest size made from each (core PICTURE_SIZES); the
// server makes the public sizes from these.
export const COVER_CROP = { aspect: 732 / 472, maxWidth: 1464 } as const;
export const LOGO_CROP = { aspect: 1, maxWidth: 800 } as const;

// Form state that re-fills from what was typed after an error, remounts after
// each save so selects show saved values (key the form on `version`), and lets
// a picked file save straight away through the hidden "stay" submitter.
export function useAutoSaveForm<V extends object>(
  action: (prev: FormState, form: FormData) => Promise<FormState>,
  initial: V,
) {
  const [state, formAction] = useActionState(action, initialFormState);
  const version = useFormVersion(state);
  const stay = useRef<HTMLButtonElement>(null);
  const v = { ...initial, ...(state.values as Partial<V> | undefined) } as V;
  const saveFile = (input: HTMLInputElement) => {
    if (input.files?.length) input.form?.requestSubmit(stay.current);
  };
  const autoSave = (ev: ChangeEvent<HTMLInputElement>) => saveFile(ev.target);
  return { state, formAction, version, stay, v, e: state.errors ?? {}, autoSave, saveFile };
}

// "Replace" (picks a file) and "Remove" (submits `removeIntent`) for a stored file.
export function FileActions({
  label,
  name,
  accept,
  removeIntent,
  onPick,
}: {
  label: string;
  name: string;
  accept: string;
  removeIntent: string;
  onPick: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <>
      <label className={f.fileAction}>
        Replace<span className="visually-hidden"> {label}</span>
        <input type="file" name={name} accept={accept} onChange={onPick} />
      </label>
      <button type="submit" name="intent" value={removeIntent} formNoValidate className={f.textAction}>
        Remove<span className="visually-hidden"> {label}</span>
      </button>
      <UploadStatus name={name} />
    </>
  );
}

// "Uploading…" with a spinner while the form is sending a file picked in input `name`.
export function UploadStatus({ name }: { name: string }) {
  const { pending, data } = useFormStatus();
  const picked = data?.get(name);
  if (!pending || !(picked instanceof File) || !picked.size) return null;
  return (
    <span className={f.uploading} role="status">
      <Spinner size={14} />
      Uploading…
    </span>
  );
}

export function FieldError({ children }: { children?: string }) {
  return children ? (
    <p className={f.error} role="alert">
      {children}
    </p>
  ) : null;
}
