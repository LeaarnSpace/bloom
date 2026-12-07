"use client";

import { useActionState, useState } from "react";
import { AREA_NAME_MAX, stateLabel } from "@bloom/core";
import { Button, ConfirmDialog, SubmitButton } from "@/ui";
import type { AreaFormState } from "./actions";
import s from "./locations.module.css";

type Save = (state: AreaFormState, formData: FormData) => Promise<AreaFormState>;

function Status({ state }: { state: AreaFormState }) {
  return (
    <span role="status" className={state.error ? s.error : s.done}>
      {state.error ?? state.done ?? ""}
    </span>
  );
}

// "Add a state": the states not listed yet.
export function AddStateForm({ states, save }: { states: string[]; save: Save }) {
  const [state, action] = useActionState(save, {});
  if (!states.length) return null;
  return (
    <form action={action} className={s.inline}>
      <label htmlFor="add-state" className={s.inlineLabel}>
        Add a state
      </label>
      <select id="add-state" name="state" className={s.control} defaultValue="">
        <option value="" disabled>
          Choose a state
        </option>
        {states.map((st) => (
          <option key={st} value={st}>
            {stateLabel(st)}
          </option>
        ))}
      </select>
      <SubmitButton size="sm" variant="secondary">
        Add state
      </SubmitButton>
      <Status state={state} />
    </form>
  );
}

// A new area in one state. The box empties once it's added, and keeps what
// was typed if it isn't (React would otherwise clear the form either way).
export function AddAreaForm({ state: stateName, save }: { state: string; save: Save }) {
  const [name, setName] = useState("");
  const [state, action] = useActionState(async (previous: AreaFormState, formData: FormData) => {
    const result = await save(previous, formData);
    if (!result.error) setName("");
    return result;
  }, {});
  const id = `add-area-${stateName}`;
  return (
    <form action={action} className={s.inline}>
      <label htmlFor={id} className="visually-hidden">
        New area in {stateLabel(stateName)}
      </label>
      <input
        id={id}
        name="area"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className={s.control}
        placeholder={`New area in ${stateLabel(stateName)}`}
        maxLength={AREA_NAME_MAX}
        required
      />
      <SubmitButton size="sm" variant="secondary">
        Add area
      </SubmitButton>
      <Status state={state} />
    </form>
  );
}

// One area: its name, with Edit (renames it in place) and Remove.
export function AreaItem({
  area,
  state: stateName,
  rename,
  remove,
}: {
  area: string;
  state: string;
  rename: Save;
  remove: (formData: FormData) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(area);
  const startEditing = () => {
    setName(area);
    setEditing(true);
  };
  const [state, action] = useActionState(async (previous: AreaFormState, formData: FormData) => {
    const result = await rename(previous, formData);
    if (!result.error) setEditing(false);
    return result;
  }, {});
  const id = `rename-${stateName}-${area}`.replace(/\W+/g, "-");
  return (
    <li className={s.area}>
      {editing ? (
        <form action={action} className={s.inline}>
          <label htmlFor={id} className="visually-hidden">
            New name for {area}
          </label>
          <input
            id={id}
            name="area"
            className={s.control}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={AREA_NAME_MAX}
            autoFocus
          />
          <SubmitButton size="sm">Save</SubmitButton>
          <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
            Cancel
          </Button>
          <Status state={state} />
        </form>
      ) : (
        <>
          <span className={s.areaName}>{area}</span>
          <span className={s.areaActions}>
            <Status state={state} />
            <Button size="sm" variant="link" onClick={startEditing} aria-label={`Edit ${area}`}>
              Edit
            </Button>
            <ConfirmDialog
              triggerLabel="Remove"
              triggerAriaLabel={`Remove ${area}`}
              title={`Remove ${area}?`}
              confirmLabel="Remove"
              action={remove}
              variant="link"
              size="sm"
            >
              It comes off {stateLabel(stateName)}’s list. Events already in {area} keep it.
            </ConfirmDialog>
          </span>
        </>
      )}
    </li>
  );
}
