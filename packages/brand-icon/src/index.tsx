import type { Metadata } from "next";
import { ImageResponse } from "next/og";
import { BLOOM_ICON_SVG, solidIconSvg } from "./icon-svg";

// The Bloom icon (the gradient sun and leaves from the logo) for browser tabs
// and home screens. Every app serves the same three files, drawn at build time
// (their routes are static):
//   /icon.svg        browser tab
//   /icon.png        browser tab fallback (browsers without SVG icons)
//   /apple-icon.png  iOS home screen, on white (iOS needs a solid background)
// The icon's own colours read on light and dark tabs alike. The back office
// passes its red instead: a red tab icon, and white on red for the home screen
// (logos/Bloom-Back-Office-Icon-*), so staff can tell it from the public apps.

export { BACK_OFFICE_RED, PROVIDER_BLACK } from "./icon-svg";

const TAB_SIZE = 32;
const TOUCH_SIZE = 180;

export function iconLinks(): Metadata["icons"] {
  // Link order matters: browsers that understand the SVG prefer it over the PNG.
  return {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: `${TAB_SIZE}x${TAB_SIZE}` },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: `${TOUCH_SIZE}x${TOUCH_SIZE}` }],
  };
}

// Tabs are tiny, so the tab icon is cropped close to the artwork; the
// home-screen icon keeps the logo's own margin.
const cropForTab = (svg: string) => svg.replace(/viewBox="[^"]*"/, 'viewBox="-2 -6.3 66.8 66.8"');
const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function render(size: number, svg: string, background?: string) {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: background ?? "transparent" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not a page */}
      <img src={dataUrl(svg)} width={size} height={size} alt="" />
    </div>,
    { width: size, height: size },
  );
}

// A dark colour would vanish on a dark browser tab bar: the SVG tab icon
// switches to `darkColour` there (the PNG fallback can't).
const withDarkColour = (svg: string, darkColour?: string) =>
  darkColour
    ? svg.replace(/(<svg[^>]*>)/, `$1<style>@media (prefers-color-scheme: dark){path{fill:${darkColour}}}</style>`)
    : svg;

/**
 * Route handlers for /icon.png, /apple-icon.png and /icon.svg. `colour` gives
 * the one-colour icon (tab in that colour, home screen white on it);
 * `darkColour` is the tab icon's colour on dark tab bars.
 */
export function brandIcons({ colour, darkColour }: { colour?: string; darkColour?: string } = {}) {
  const tabSvg = cropForTab(colour ? solidIconSvg(colour) : BLOOM_ICON_SVG);
  return {
    tabPng: () => render(TAB_SIZE, tabSvg),
    touchPng: () =>
      colour ? render(TOUCH_SIZE, solidIconSvg("#ffffff"), colour) : render(TOUCH_SIZE, BLOOM_ICON_SVG, "#ffffff"),
    tabSvg: async (): Promise<Response> =>
      new Response(
        withDarkColour(tabSvg, darkColour).replace(
          /width="100" height="100"/,
          `width="${TAB_SIZE}" height="${TAB_SIZE}"`,
        ),
        {
          headers: { "Content-Type": "image/svg+xml" },
        },
      ),
  };
}
