/** Joins the truthy class names: cx(s.card, active && s.active, className). */
export const cx = (...classes: (string | false | null | undefined)[]): string => classes.filter(Boolean).join(" ");
