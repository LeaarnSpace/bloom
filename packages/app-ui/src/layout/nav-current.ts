// Whether a nav link is the current section: its page or any page under it
// (the home link only on the home page).
export const isCurrentPath = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
