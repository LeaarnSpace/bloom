/** Joins class names, leaving out the missing ones. */
export const cx = (...names: (string | undefined | false)[]) => names.filter(Boolean).join(" ");
