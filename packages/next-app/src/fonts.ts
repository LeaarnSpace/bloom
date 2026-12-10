import { Manrope } from "next/font/google";

// Bloom's typeface in every app. Self-hosted at build time by next/font (no
// request to Google from visitors). Manrope is a variable font, so one file
// covers every weight the apps use (300-700).
export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});
