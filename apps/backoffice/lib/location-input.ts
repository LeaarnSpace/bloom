import { findArea, formText as text, locationOfArea, type Location } from "@bloom/core";

// The state and (optional) area posted by the provider and listing forms,
// checked against the Areas page's list. The state is posted as "city", the
// field providers and listings keep it in; the area comes back in its saved
// spelling.
export function parseStateArea(
  formData: FormData,
  locations: readonly Location[],
): { city?: string; area?: string; errors: { city?: string; area?: string } } {
  const city = locations.find((l) => l.state === text(formData, "city"))?.state;
  if (!city) return { errors: { city: "Choose a state." } };
  const area = text(formData, "area");
  if (!area) return { city, errors: {} };
  const location = locationOfArea(locations, city, area);
  if (!location) return { city, errors: { area: `Choose an area in ${city}.` } };
  return { city, area: findArea(location.areas, area), errors: {} };
}
