import { readFile } from "node:fs/promises";
import type { Metadata } from "next";
import { ImageResponse } from "next/og";

// The Bloom icon: a "B" in Manrope Bold, the logo's font and weight, in each
// app's own colour so open tabs are easy to tell apart. Every app serves the
// same three files, drawn at build time (their routes are static):
//   /icon.svg        browser tab, switches to a lighter colour in dark mode
//   /icon.png        browser tab fallback (browsers without SVG icons)
//   /apple-icon.png  iOS home screen, on white (iOS needs a solid background)

export interface IconColours {
  /** The "B" on light tabs and the home-screen icon. */
  light: string;
  /** The "B" on dark tabs. */
  dark: string;
}

export const ICON_COLOURS = {
  /** The public site (bloom.ng and /events): ink. */
  site: { light: "#0e1b34", dark: "#ffffff" },
  /** The provider app: green. */
  provider: { light: "#25982e", dark: "#6fd178" },
  /** The back office: red. */
  backoffice: { light: "#c62828", dark: "#ff7a72" },
} as const satisfies Record<string, IconColours>;

const TAB_SIZE = 32;
const TOUCH_SIZE = 180;

/** Under a basePath (e.g. "/events") the files live under it too. */
export function iconLinks(basePath = ""): Metadata["icons"] {
  // Link order matters: browsers that understand the SVG prefer it over the PNG.
  return {
    icon: [
      { url: `${basePath}/icon.png`, type: "image/png", sizes: `${TAB_SIZE}x${TAB_SIZE}` },
      { url: `${basePath}/icon.svg`, type: "image/svg+xml" },
    ],
    apple: [{ url: `${basePath}/apple-icon.png`, type: "image/png", sizes: `${TOUCH_SIZE}x${TOUCH_SIZE}` }],
  };
}

const manropeBold = () => readFile(new URL("../assets/manrope-700.woff", import.meta.url));

async function letterB({ size, color, background }: { size: number; color: string; background?: string }) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: background ?? "transparent",
        color,
        fontFamily: "Manrope",
        fontWeight: 700,
        // The capital fills most of a tab icon; the touch icon keeps a margin.
        fontSize: size * (background ? 0.78 : 1.12),
        lineHeight: 1,
        // Optical centring: Manrope's line box sits the capital slightly low,
        // and the B has more space on its left than its right.
        paddingBottom: size * (background ? 0.02 : 0.03),
        paddingRight: size * 0.03,
      }}
    >
      B
    </div>,
    {
      width: size,
      height: size,
      fonts: [{ name: "Manrope", data: await manropeBold(), weight: 700, style: "normal" }],
    },
  );
}

/** Route handlers for /icon.png, /apple-icon.png and /icon.svg in one colour. */
export function brandIcons(colours: IconColours) {
  return {
    tabPng: () => letterB({ size: TAB_SIZE, color: colours.light }),
    touchPng: () => letterB({ size: TOUCH_SIZE, color: colours.light, background: "#ffffff" }),
    // Two renders of the same "B", switched by the browser's colour scheme so
    // the icon stays visible on dark tabs. 2x for sharp high-density screens.
    async tabSvg(): Promise<Response> {
      const size = TAB_SIZE * 2;
      const dataUri = async (color: string) =>
        `data:image/png;base64,${Buffer.from(await (await letterB({ size, color })).arrayBuffer()).toString("base64")}`;
      const [light, dark] = await Promise.all([dataUri(colours.light), dataUri(colours.dark)]);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${TAB_SIZE}" height="${TAB_SIZE}">
<style>.dark{display:none}@media (prefers-color-scheme:dark){.light{display:none}.dark{display:inline}}</style>
<image class="light" width="${size}" height="${size}" href="${light}"/>
<image class="dark" width="${size}" height="${size}" href="${dark}"/>
</svg>`;
      return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
    },
  };
}
