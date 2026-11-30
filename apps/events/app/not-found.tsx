import type { Metadata } from "next";
import { CleanEnded } from "@/designs/clean/Ended";
import { WarmEnded } from "@/designs/warm/Ended";
import { activeDesign } from "@/lib/design";
import { similarTo } from "@/lib/event";

export const metadata: Metadata = { title: "Event unavailable", robots: { index: false } };

// Unknown, removed and finished events all land here.
export default async function NotFound() {
  const [design, stillOn] = await Promise.all([activeDesign(), similarTo(undefined)]);
  return design === "warm" ? <WarmEnded stillOn={stillOn} /> : <CleanEnded stillOn={stillOn} />;
}
