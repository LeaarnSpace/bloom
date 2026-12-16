import { NextResponse, type NextRequest } from "next/server";
import { platformToday } from "@bloom/core";
import { DESIGN_COOKIE } from "@bloom/design-kit";
import { designFromCookie } from "@/events/lib/design";
import { periodOfPath } from "@/events/lib/periods";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [first] = pathname.split("/").filter(Boolean);

  // What's on, activities and providers: each design is a static copy under
  // /<design>/…; the visitor's design cookie picks one, and the address bar
  // keeps the plain address.
  if (first && PAGES.has(first)) {
    const design = designFromCookie(request.cookies.get(DESIGN_COOKIE)?.value);
    const url = request.nextUrl.clone();
    // /events/today and the like are built per day (see their page).
    const period = periodOfPath(pathname);
    url.pathname = period ? `/${design}/events/when/${period}/${platformToday()}` : `/${design}${pathname}`;
    return NextResponse.rewrite(url);
  }
  // The design copies are internal only.
  return new NextResponse("Not found", { status: 404 });
}

const PAGES = new Set(["events", "activities", "listings", "providers"]);

export const config = {
  matcher: [
    // What’s on pages (not its files, nor its pictures and ad routes).
    "/events",
    "/events/:slug([^/.]+)",
    "/clean/:path*",
    "/warm/:path*",
    "/activities",
    "/activities/:category([^/.]+)",
    "/listings/:id([^/.]+)",
    "/providers/:slug([^/.]+)",
  ],
};
