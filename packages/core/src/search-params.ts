/** The first value of a URL search param (Next gives string | string[] | undefined); empty is undefined. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v || undefined;
}
