"use client";

import { useState } from "react";
import { stateLabel, type Location } from "@bloom/core";
import { SelectField } from "@/ui";
import { AreaField } from "./AreaField";

// State and area for a provider or listing, from the Areas page's list. The
// state is posted as "city", the field providers and listings keep it in. A
// saved state or area no longer on the list just isn't preselected.
export function StateAreaFields({
  locations,
  state,
  area,
  errors,
}: {
  locations: readonly Location[];
  state?: string;
  area?: string;
  errors: { city?: string; area?: string };
}) {
  const initial = locations.some((l) => l.state === state) ? state! : "";
  const [stateName, setStateName] = useState(initial);
  return (
    <>
      <SelectField
        name="city"
        label="State"
        value={stateName}
        onChange={(e) => setStateName(e.target.value)}
        error={errors.city}
      >
        <option value="" disabled>
          Choose…
        </option>
        {locations.map((l) => (
          <option key={l.id} value={l.state}>
            {stateLabel(l.state)}
          </option>
        ))}
      </SelectField>
      <AreaField
        key={stateName}
        state={stateName}
        areas={locations.find((l) => l.state === stateName)?.areas ?? []}
        defaultValue={stateName === initial ? area : undefined}
        error={errors.area}
      />
    </>
  );
}
