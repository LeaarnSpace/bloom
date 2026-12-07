import { byStateOrder, findArea, sortAreas, tidyAreaName, withArea, type Location, type Locations } from "@bloom/core";

// The areas Bloom starts with (the same as the database's first rows, see
// adapters-postgres drizzle/0011_locations.sql).
export const SEED_LOCATIONS: { state: string; areas: string[] }[] = [
  {
    state: "Lagos",
    areas: [
      "Agbado/Oke-Odo",
      "Agboyi-Ketu",
      "Ayobo-Ipaja",
      "Bariga",
      "Egbe-Idimu",
      "Ejigbo",
      "Gbagada",
      "Ikeja",
      "Ikoyi",
      "Lagos Island",
      "Lekki",
      "Ojodu",
      "Surulere",
      "Victoria Island",
      "Yaba",
    ],
  },
  { state: "Abuja", areas: ["Abaji", "Abuja Municipal (AMAC)", "Bwari", "Gwagwalada", "Kuje", "Kwali"] },
];

// Locations in memory: for local runs without a database, and for tests.
export function createMemoryLocations(seed = SEED_LOCATIONS): Locations {
  let nextId = 1;
  const rows = new Map<string, Location>();
  for (const { state, areas } of seed) rows.set(state, { id: String(nextId++), state, areas: sortAreas(areas) });
  const row = (state: string) =>
    rows.get(state) ?? rows.set(state, { id: String(nextId++), state, areas: [] }).get(state)!;
  const copy = (l: Location): Location => ({ ...l, areas: [...l.areas] });

  return {
    async all() {
      return [...rows.values()].sort((a, b) => byStateOrder(a.state, b.state)).map(copy);
    },
    async addState(state) {
      return copy(row(state));
    },
    async addArea(state, area) {
      const location = row(state);
      const { areas, saved } = withArea(location.areas, area);
      location.areas = areas;
      return saved;
    },
    async renameArea(state, from, to) {
      const location = rows.get(state);
      const current = location && findArea(location.areas, from);
      if (!location || !current) return false;
      const others = location.areas.filter((a) => a !== current);
      location.areas = withArea(others, tidyAreaName(to)).areas;
      return true;
    },
    async removeArea(state, area) {
      const location = rows.get(state);
      if (location) location.areas = location.areas.filter((a) => a.toLowerCase() !== area.toLowerCase());
    },
  };
}
