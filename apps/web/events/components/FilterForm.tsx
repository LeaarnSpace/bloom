"use client";

import { useEffect, useRef, type FormHTMLAttributes } from "react";
import { goTo } from "@/events/lib/navigate";
import { withBase } from "@/events/lib/paths";

type Props = Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "method"> & {
  /**
   * The search the page was rendered for (toSearch(params)). When it changes
   * (a chip removed, "Clear all", the back button) the fields are reset to it.
   */
  state: string;
  /**
   * Apply every change straight away: `true` always, or a media query to do it
   * only while it matches (below it, changes wait for the form's own button).
   */
  auto?: boolean | string;
  /** The listing's address without its query; What's on by default. */
  action?: string;
};

// A GET form of filters for the listing ("/"). Applying it only changes the
// URL and the page reworks the results in the browser (no server request):
// the page keeps its scroll position and the form is never rebuilt, so open
// sections, the focused field and an open sheet stay as they are.
// Without JavaScript it is a plain GET form.
//
// A "select all" box (data-controls="X") ticks or clears every box marked
// data-group="X"; it has no name of its own, so it isn't sent. A field still
// at its data-default value (e.g. a slider at its end) is left out of the URL.
// A select gives its value in data-value as well as defaultValue: React doesn't
// update a select's default, so there's nothing else to bring it back to.
export function FilterForm({ state, auto = false, action = withBase("/"), children, ...props }: Props) {
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = ref.current;
    if (!form || !auto) return;
    const onChange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const group = target.dataset.controls;
      if (group) {
        for (const box of form.querySelectorAll<HTMLInputElement>(`input[data-group="${CSS.escape(group)}"]`)) {
          box.checked = target.checked;
        }
      }
      if (auto === true || matchMedia(auto).matches) form.requestSubmit();
    };
    form.addEventListener("change", onChange);
    form.dataset.auto = "";
    return () => {
      form.removeEventListener("change", onChange);
      delete form.dataset.auto;
    };
  }, [auto]);

  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    const onFormData = (e: FormDataEvent) => {
      for (const field of form.querySelectorAll<HTMLInputElement>("[name][data-default]")) {
        if (field.value === field.dataset.default) e.formData.delete(field.name);
      }
    };
    form.addEventListener("formdata", onFormData);
    return () => form.removeEventListener("formdata", onFormData);
  }, []);

  // Fields are uncontrolled, so React updates only their defaults when the page
  // re-renders. Bring what's shown back in line with the URL.
  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    for (const field of form.elements) {
      if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) {
        field.checked = field.defaultChecked;
      } else if (field instanceof HTMLSelectElement) {
        field.value = field.dataset.value ?? "";
      }
    }
  }, [state]);

  return (
    <form
      {...props}
      ref={ref}
      action={action}
      method="get"
      data-listing=""
      onSubmit={(e) => {
        props.onSubmit?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        const form = e.currentTarget;
        // Building the FormData runs the "formdata" handler above.
        const query = new URLSearchParams(
          [...new FormData(form)].map(([name, value]) => [name, String(value)] as [string, string]),
        ).toString();
        goTo(`${action}${query ? `?${query}` : ""}`);
        // On phones the filters are a popover sheet: close it to show the results.
        if (form.popover && form.matches(":popover-open")) form.hidePopover();
      }}
    >
      {children}
    </form>
  );
}
