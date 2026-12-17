"use client";

import { useState } from "react";
import { AREA_NAME_MAX, findArea, sortAreas, stateLabel } from "@bloom/core";
import { SelectField, TextField } from "@/ui";
import s from "./AreaField.module.css";

const NEW = "__new";

// The state's saved areas, or (with `allowNew`) a new one typed in: it joins
// the state's list when the form is saved (and the Areas page can tidy it
// later).
export function AreaField({
  state,
  areas,
  defaultValue,
  allowNew = false,
  error,
}: {
  /** Empty while no state is chosen. */
  state: string;
  /** The state's saved areas. */
  areas: readonly string[];
  defaultValue?: string;
  allowNew?: boolean;
  error?: string;
}) {
  const saved = defaultValue ? findArea(areas, defaultValue) : undefined;
  // Where new areas may be added, one the record already has stays choosable
  // even if it's off the list. Elsewhere it just isn't preselected.
  const kept = allowNew && defaultValue && !saved ? defaultValue : undefined;
  const options = kept ? sortAreas([...areas, kept]) : areas;
  const [choice, setChoice] = useState(saved ?? kept ?? "");
  const adding = choice === NEW;
  const hint = !state
    ? "Choose a state first."
    : areas.length
      ? undefined
      : `No areas saved for ${stateLabel(state)} yet.`;
  return (
    <div className={s.areaField}>
      <SelectField
        name={adding ? "areaChoice" : "area"}
        label="Area"
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        hint={adding ? undefined : hint}
        error={adding ? undefined : error}
      >
        <option value="">Not set</option>
        {options.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
        {allowNew && <option value={NEW}>＋ Add a new area…</option>}
      </SelectField>
      {adding && (
        <TextField
          name="area"
          label={`New area in ${stateLabel(state)}`}
          hint="Added to the list when you save."
          maxLength={AREA_NAME_MAX}
          autoFocus
          error={error}
        />
      )}
    </div>
  );
}
