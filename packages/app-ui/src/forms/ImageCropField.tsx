"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from "react";
import { cx } from "@bloom/core";
import { Spinner } from "../feedback/Spinner";
import { Icon } from "../icons/Icon";
import { canSetFiles, setInputFile } from "./crop-file";
import { ImageCropper } from "./ImageCropper";
import s from "./ImageCropField.module.css";

const noSubscribe = () => () => {};

export interface ImageCropFieldProps {
  /** Form field name the cropped picture is sent as. */
  name: string;
  /** What the picture is, in lower case ("cover image", "logo"). */
  label: string;
  /** Frame shape, width ÷ height. */
  aspect: number;
  /** Widest the cropped picture is made, in pixels. */
  maxWidth: number;
  accept?: string;
  /** The saved picture, if any. */
  current?: { src: string; name: string };
  /** "wide": preview beside the actions (covers); "square": a small tile beside them (logos);
   *  "tile": a dashed "＋" tile in the frame's shape that only adds a picture (photo grids). */
  layout?: "wide" | "square" | "tile";
  /** Wide and tile layouts with nothing saved: the drop zone's text (hidden on tiles) and hint. */
  emptyLabel?: ReactNode;
  hint?: ReactNode;
  /** Square layout with nothing saved: shown in the tile (initials). */
  placeholder?: ReactNode;
  /** Fill see-through parts with white (photos); leave false for logos. */
  opaque?: boolean;
  /** More actions after Replace / Crop again ("Remove"). */
  actions?: ReactNode;
  /** Shown under the actions, e.g. an "Uploading…" status. */
  status?: ReactNode;
  /** Runs once the cropped picture is in the field (to save straight away). */
  onPicked?: (input: HTMLInputElement) => void;
}

type Picked = { url: string; file: File; original: File };

// A picture upload with cropping. Picking a picture opens ImageCropper; the
// cropped result goes into this field's real file input, so the form sends it
// like any other upload. Browsers that can't set a file input's files send the
// picture as picked. The one file input stays mounted whatever is shown, so a
// picked file is never lost when the preview appears.
export function ImageCropField({
  name,
  label,
  aspect,
  maxWidth,
  accept = "image/jpeg,image/png,image/webp",
  current,
  layout = "wide",
  emptyLabel,
  hint,
  placeholder,
  opaque = false,
  actions,
  status,
  onPicked,
}: ImageCropFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  // The picture in the crop dialog; `fromInput` when it was picked in the file input.
  const [cropping, setCropping] = useState<{ file: File; fromInput: boolean } | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState("");
  const [dragging, setDragging] = useState(false);
  // Whether this browser lets a cropped file go back into the input. Read after
  // hydration (false on the server), so both render the same first.
  const settable = useSyncExternalStore(noSubscribe, canSetFiles, () => false);

  useEffect(() => () => void (picked && URL.revokeObjectURL(picked.url)), [picked]);

  // A form reset (React does one after each action) empties the input, so the
  // preview goes back to the saved picture.
  useEffect(() => {
    const form = input.current?.form;
    const onReset = () => setPicked(null);
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);

  function pick(file: File | undefined, fromInput: boolean) {
    setProblem("");
    if (!file || !input.current) return;
    if (file.type.startsWith("image/") && canSetFiles()) return setCropping({ file, fromInput });
    // Not a picture (the server explains), or no way to crop: send it as picked.
    if (fromInput || setInputFile(input.current, file)) onPicked?.(input.current);
  }

  function done(cropped: File, original: File) {
    setCropping(null);
    const el = input.current;
    if (!el) return;
    setInputFile(el, cropped);
    setPicked({ url: URL.createObjectURL(cropped), file: cropped, original });
    onPicked?.(el);
  }

  function cancel() {
    setCropping(null);
    // A new pick replaced what the input held: put back the last crop, if any.
    if (cropping?.fromInput && input.current) setInputFile(input.current, picked?.file ?? null);
  }

  async function cropAgain() {
    if (picked) return setCropping({ file: picked.original, fromInput: false });
    if (!current) return;
    setOpening(true);
    setProblem("");
    try {
      const res = await fetch(current.src);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      setCropping({ file: new File([blob], current.name, { type: blob.type }), fromInput: false });
    } catch {
      setProblem("Couldn’t open the picture. Try again.");
    } finally {
      setOpening(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0], false);
  }

  const choose = () => input.current?.click();
  const src = picked?.url ?? current?.src;
  const fileName = picked?.file.name ?? current?.name;
  const canCropAgain = !!picked || (!!current && settable);
  const style = { "--aspect": aspect } as CSSProperties;

  const controls = (
    <span className={s.actions}>
      <button type="button" className={s.action} onClick={choose}>
        {src ? "Replace" : "Upload"}
        <span className="visually-hidden"> {label}</span>
      </button>
      {src && canCropAgain && (
        <button type="button" className={s.action} onClick={cropAgain} disabled={opening} aria-busy={opening}>
          {opening && <Spinner size={12} />}
          Crop again<span className="visually-hidden"> {label}</span>
        </button>
      )}
      {actions}
    </span>
  );

  return (
    <div className={cx(s.field, s[layout])} style={style}>
      <input
        ref={input}
        type="file"
        name={name}
        accept={accept}
        hidden
        tabIndex={-1}
        onChange={(e) => pick(e.target.files?.[0], true)}
      />

      {layout !== "square" && !src ? (
        <button
          type="button"
          className={cx(s.zone, layout === "tile" && s.tileZone)}
          data-dragging={dragging || undefined}
          onClick={choose}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <span className={s.zoneIcon} aria-hidden="true">
            <Icon name="plus" size={16} strokeWidth={1.6} />
          </span>
          <span className={layout === "tile" ? "visually-hidden" : s.zoneLabel}>{emptyLabel ?? `Upload ${label}`}</span>
          {hint && layout !== "tile" && <span className={s.zoneHint}>{hint}</span>}
        </button>
      ) : layout === "tile" ? (
        // Picked and saving: the cropped picture holds the tile until the page shows it.
        <span className={s.preview}>
          <img src={src} alt={`Your ${label}`} className={s.image} />
        </span>
      ) : (
        <div className={s.row}>
          <span className={s.preview} data-empty={src ? undefined : ""}>
            {src ? <img src={src} alt={`Your ${label}`} className={s.image} /> : placeholder}
          </span>
          <span className={s.text}>
            <span className={s.name}>{fileName ?? `No ${label} yet`}</span>
            {controls}
          </span>
        </div>
      )}

      {problem && (
        <p className={s.problem} role="alert">
          {problem}
        </p>
      )}
      {status}

      {cropping && (
        <ImageCropper
          key={`${cropping.file.name}-${cropping.file.lastModified}-${cropping.file.size}`}
          file={cropping.file}
          aspect={aspect}
          maxWidth={maxWidth}
          accept={accept}
          opaque={opaque}
          title={`Crop your ${label}`}
          onDone={done}
          onCancel={cancel}
        />
      )}
    </div>
  );
}
