import {
  BUSINESS_TYPES,
  CATEGORIES,
  CITIES,
  cityOfArea,
  FREQUENCIES,
  GROUP_SIZES,
  PRICE_BASES,
  SEASONS,
} from "@bloom/core";
import { formatTime, type SelectOptions } from "@bloom/app-ui";
import { PRICE_BASIS_LABELS } from "./listing-view";
import { yearsLabel } from "./provider-view";

// Select options built from the core vocabulary, so forms and server-side
// validation always agree.

// Values are "City|Area" (area names repeat across cities).
export const AREA_OPTIONS: SelectOptions = CITIES.map((c) => ({
  group: c.name,
  options: c.areas.map((a) => ({ value: `${c.name}|${a}`, label: a })),
}));

// Area selects post "City|Area" because area names repeat across cities (GRA).
export function parseArea(value: string): { city: string; area: string } | null {
  const [city = "", area = ""] = value.split("|");
  return cityOfArea(area, city) ? { city, area } : null;
}

export function areaValue(city?: string, area?: string): string {
  return city && area ? `${city}|${area}` : "";
}

export const CATEGORY_OPTIONS: SelectOptions = CATEGORIES.map((c) => c.name);

export const YEARS_OPTIONS: SelectOptions = [...Array.from({ length: 20 }, (_, i) => i), 20].map((n) => ({
  value: String(n),
  label: yearsLabel(n),
}));

export const BUSINESS_TYPE_OPTIONS: SelectOptions = BUSINESS_TYPES;

// Listing steps (439:9797 – 439:10112).
export const GROUP_SIZE_OPTIONS: SelectOptions = GROUP_SIZES;
export const SEASON_OPTIONS: SelectOptions = SEASONS;
export const FREQUENCY_OPTIONS: SelectOptions = FREQUENCIES.map((f) => ({
  value: f,
  label: f[0]!.toUpperCase() + f.slice(1),
}));
export const PRICE_BASIS_OPTIONS: SelectOptions = PRICE_BASES.map((b) => ({ value: b, label: PRICE_BASIS_LABELS[b] }));

// Half-hour slots from 6am to 9pm, shown as "9:00am".
export const TIME_OPTIONS: SelectOptions = Array.from({ length: 31 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${minutes % 60 === 0 ? "00" : "30"}`;
  return { value, label: formatTime(value) };
});

export const DURATIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];
export const DURATION_OPTIONS: SelectOptions = DURATIONS.map((m) => ({
  value: String(m),
  label:
    m < 60 ? `${m} minutes` : m % 60 === 0 ? `${m / 60} hour${m === 60 ? "" : "s"}` : `${Math.floor(m / 60)}½ hours`,
}));
