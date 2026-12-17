import { findArea, locationOfArea, type Location } from "@bloom/core";
import type { SelectOptions } from "@bloom/app-ui";
import { cache } from "react";
import { services } from "@/services";

// States and their areas live in the database (services.locations), kept by
// staff on the back office's Areas page, so the provider app never keeps its
// own list. Server-only: client components get the options as props.

// Once per request, however many components ask.
const getLocations = cache((): Promise<Location[]> => services.locations.all());

// Grouped by state. Values are "State|Area" because area names repeat across
// states (GRA). A saved area staff have since removed isn't offered, so the
// select starts empty and the provider picks again.
export async function getAreaOptions(): Promise<SelectOptions> {
  // A state without areas yet has nothing to pick, so it isn't shown.
  return (await getLocations())
    .filter((l) => l.areas.length > 0)
    .map((l) => ({
      group: l.state,
      options: l.areas.map((a) => ({ value: areaValue(l.state, a), label: a })),
    }));
}

// The posted "State|Area" as saved, or null when it isn't in the table.
export async function parseArea(value: string): Promise<{ city: string; area: string } | null> {
  const [state = "", area = ""] = value.split("|");
  const location = locationOfArea(await getLocations(), state, area);
  return location ? { city: location.state, area: findArea(location.areas, area)! } : null;
}

export function areaValue(city?: string, area?: string): string {
  return city && area ? `${city}|${area}` : "";
}
