/** Hidden fields for the choices a form doesn't show itself, so applying it keeps them. */
export function HiddenFields({ fields }: { fields: [string, string][] }) {
  return fields.map(([name, value], i) => (
    <input key={`${name}-${value}-${i}`} type="hidden" name={name} value={value} />
  ));
}
