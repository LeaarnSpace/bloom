"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import s from "./FileDrop.module.css";
import { NavIcon } from "./NavIcon";
import { Spinner } from "./Spinner";

// A file field shown as a drop area: drag a file onto it, or click (or Tab +
// Enter) to choose one. The real <input type="file"> stays inside it, so the
// file is sent with the form like any other field.
export function FileDrop({
  name,
  label,
  accept,
  hint,
  error,
  sent,
  busy,
  failed,
}: {
  name: string;
  label: string;
  /** e.g. ".xlsx,.csv" */
  accept?: string;
  hint?: React.ReactNode;
  error?: string;
  /** The file sent last, still named after the form resets, so it's clear what went. */
  sent?: string;
  /** The form is sending the chosen file. */
  busy?: boolean;
  /** The last file sent wasn't accepted (the form shows why). */
  failed?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>();
  const [over, setOver] = useState(false);
  // dragenter/dragleave fire for every child crossed; count to know when the pointer really left.
  const depth = useRef(0);
  const id = `field-${name}`;

  // React resets a form after its action runs; forget the shown name with it.
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setFileName(undefined);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");

  function drop(e: DragEvent) {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (!file || !input.current) return;
    const files = new DataTransfer();
    files.items.add(file);
    input.current.files = files.files;
    setFileName(file.name);
  }

  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className={s.field}>
      <span className={s.label} id={`${id}-label`}>
        {label}
      </span>
      <label
        htmlFor={id}
        className={s.zone}
        data-over={over || undefined}
        data-state={busy ? "busy" : fileName ? "chosen" : sent ? (failed ? "failed" : "sent") : undefined}
        data-invalid={error ? true : undefined}
        onDragEnter={(e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          depth.current++;
          setOver(true);
        }}
        onDragOver={(e) => hasFiles(e) && e.preventDefault()}
        onDragLeave={() => {
          if (--depth.current <= 0) ((depth.current = 0), setOver(false));
        }}
        onDrop={drop}
      >
        {busy ? <Spinner size={28} className={s.icon} /> : <NavIcon name="upload" size={28} className={s.icon} />}
        <span className={s.prompt} aria-live="polite">
          <strong>{fileName ?? sent ?? "Drop your file here"}</strong>
          <span className={s.sub}>
            {fileName
              ? busy
                ? "Uploading…"
                : "Ready to upload. Drop another file or click to change it"
              : sent
                ? failed
                  ? "Not imported (see why above). Fix it, then drop it here again"
                  : "Uploaded. Drop another file or click to choose one"
                : "or click to choose one"}
          </span>
        </span>
        <input
          ref={input}
          id={id}
          name={name}
          type="file"
          accept={accept}
          className={s.input}
          aria-labelledby={`${id}-label`}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => setFileName(e.currentTarget.files?.[0]?.name)}
        />
      </label>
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
