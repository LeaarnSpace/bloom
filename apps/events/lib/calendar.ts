import { addDays, type LocalDate } from "@bloom/core";
import { mondayOf } from "./dates";

/** Six Monday-first weeks covering the month ("YYYY-MM"), as in the date picker. */
export function monthGrid(month: string): LocalDate[][] {
  const start = mondayOf(`${month}-01`);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}
