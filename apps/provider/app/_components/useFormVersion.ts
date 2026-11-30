import { useRef } from "react";

// React resets a form after its action runs, putting each field back to its
// defaultValue. Selects don't follow a changed defaultValue, so a saved choice
// would visually revert. Keying the form on this version remounts it with the
// fresh saved (or re-submitted) values whenever the action state changes.
export function useFormVersion(state: unknown): number {
  const ref = useRef({ state, version: 0 });
  if (ref.current.state !== state) ref.current = { state, version: ref.current.version + 1 };
  return ref.current.version;
}
