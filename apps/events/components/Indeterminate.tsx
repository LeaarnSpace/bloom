"use client";

import { useEffect, useRef, type InputHTMLAttributes } from "react";

// A checkbox that can show "some ticked" (the DOM-only indeterminate state).
export function Checkbox({
  indeterminate = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input ref={ref} type="checkbox" {...props} />;
}
