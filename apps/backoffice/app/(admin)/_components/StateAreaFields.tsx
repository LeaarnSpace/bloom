"use client";

import { useState } from "react";
import { stateLabel, type Location } from "@bloom/core";
import { SelectField } from "@/ui";
import { AreaField } from "./AreaField";

// State and area, the areas from the Areas page's list. Providers and listings
// post the state as "city" (the field they keep it in) and choose from the
// states on that list; a saved state or area no longer on it just isn't
// preselected. Events post "state", offer every state with one preselected,
// and may add a new area (`allowNew`).
export function StateAreaFields({
  locations,
  state,
  area,
  errors,
  name = "city",
  states,
  defaultState,
  allowNew,
}: {
  locations: readonly Location[];
  state?: string;
  area?: string;
  errors: Partial<Record<string, string>>;
  /** The state field's name. */
  name?: "city" | "state";
  /** The states to offer; by default those on the Areas page. */
  states?: readonly string[];
  /** Chosen when there's no saved state; without one the list starts on "Choose…". */
  defaultState?: string;
  allowNew?: boolean;
}) {
  const offered = states ?? locations.map((l) => l.state);
  const initial = state && offered.includes(state) ? state : (defaultState ?? "");
  const [stateName, setStateName] = useState(initial);
  return (
    <>
      <SelectField
        name={name}
        label="State"
        value={stateName}
        onChange={(e) => setStateName(e.target.value)}
        error={errors[name]}
      >
        {!defaultState && (
          <option value="" disabled>
            Choose…
          </option>
        )}
        {offered.map((st) => (
          <option key={st} value={st}>
            {stateLabel(st)}
          </option>
        ))}
      </SelectField>
      <AreaField
        key={stateName}
        state={stateName}
        areas={locations.find((l) => l.state === stateName)?.areas ?? []}
        allowNew={allowNew}
        defaultValue={stateName === initial ? area : undefined}
        error={errors.area}
      />
    </>
  );
}
