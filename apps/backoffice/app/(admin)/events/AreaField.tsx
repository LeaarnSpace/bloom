"use client";

import { useState } from "react";
import { AREA_NAME_MAX, findArea, sortAreas, stateLabel } from "@bloom/core";
import { SelectField, TextField } from "@/ui";
import s from "./events.module.css";

const NEW = "__new";

// The state's saved areas, or a new one typed in: it joins the state's list
// when the event is saved (and the Areas page can tidy it later).
export function AreaField({
  state,
  areas,
  defaultValue,
  error,
}: {
  state: string;
  /** The state's saved areas. */
  areas: readonly string[];
  defaultValue?: string;
  error?: string;
}) {
  // An area the event already has stays choosable even if it's off the list.
  const saved = defaultValue ? findArea(areas, defaultValue) : undefined;
  const options = defaultValue && !saved ? sortAreas([...areas, defaultValue]) : areas;
  const [choice, setChoice] = useState(saved ?? defaultValue ?? "");
  const adding = choice === NEW;
  return (
    <div className={s.areaField}>
      <SelectField
        name={adding ? "areaChoice" : "area"}
        label="Area"
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        hint={adding ? undefined : areas.length ? undefined : `No areas saved for ${stateLabel(state)} yet.`}
        error={adding ? undefined : error}
      >
        <option value="">Not set</option>
        {options.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
        <option value={NEW}>＋ Add a new area…</option>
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
