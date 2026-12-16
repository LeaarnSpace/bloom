import { NextResponse, type NextRequest } from "next/server";
import { platformToday } from "@bloom/core";
import { DESIGN_COOKIE } from "@bloom/design-kit";
import { designFromCookie, isEventsDesign } from "@/events/lib/design";
import { periodOfPath } from "@/events/lib/periods";
import { siteMode } from "@/lib/site-mode";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [first] = pathname.split("/").filter(Boolean);

  // What's on: each design is a static copy under /<design>/events; the
  // visitor's design cookie picks one, and the address bar keeps /events.
  if (first === "events") {
    const design = designFromCookie(request.cookies.get(DESIGN_COOKIE)?.value);
    const url = request.nextUrl.clone();
    // /events/today and the like are built per day (see their page).
    const period = periodOfPath(pathname);
    url.pathname = period ? `/${design}/events/when/${period}/${platformToday()}` : `/${design}${pathname}`;
    return NextResponse.rewrite(url);
  }
  // The design copies are internal only (any other first segment is a 404 already).
  if (first && isEventsDesign(first)) return new NextResponse("Not found", { status: 404 });

  // Before launch, public pages other than the coming-soon page send visitors home.
  if (siteMode() === "full") return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url), 307);
}

export const config = {
  matcher: [
    // What’s on pages (not its files, nor its pictures and ad routes).
    "/events",
    "/events/:slug([^/.]+)",
    "/clean/:path*",
    "/warm/:path*",
    "/listings/:path*",
    "/providers/:path*",
  ],
};
