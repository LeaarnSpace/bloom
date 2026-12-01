import type { Metadata } from "next";
import { CleanEnded } from "@/events/designs/clean/Ended";
import { WarmEnded } from "@/events/designs/warm/Ended";
import { activeDesign } from "@/events/lib/design";
import { similarTo } from "@/events/lib/event";

export const metadata: Metadata = { title: "Event unavailable", robots: { index: false } };

// Unknown, removed and finished events all land here.
export default async function NotFound() {
  const [design, stillOn] = await Promise.all([activeDesign(), similarTo(undefined)]);
  return design === "warm" ? <WarmEnded stillOn={stillOn} /> : <CleanEnded stillOn={stillOn} />;
}
