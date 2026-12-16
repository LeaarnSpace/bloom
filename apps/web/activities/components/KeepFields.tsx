import { fields, type ActivityParams } from "@/activities/lib/params";

/** Hidden fields for the choices a form doesn't show itself, so applying it keeps them. `omit`: its own fields' names. */
export function KeepFields({ params, omit }: { params: ActivityParams; omit: string[] }) {
  return fields(params)
    .filter(([name]) => !omit.includes(name))
    .map(([name, value]) => <input key={`${name}-${value}`} type="hidden" name={name} value={value} />);
}
