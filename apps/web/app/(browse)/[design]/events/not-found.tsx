import type { Metadata } from "next";
import { ByDesign } from "@/events/components/ByDesign";
import { CleanEnded } from "@/events/designs/clean/Ended";
import { WarmEnded } from "@/events/designs/warm/Ended";
import { similarTo } from "@/events/lib/event";

export const metadata: Metadata = { title: "Event unavailable", robots: { index: false } };

// Unknown, removed and finished events all land here.
export default async function NotFound() {
  const stillOn = await similarTo(undefined);
  return <ByDesign clean={<CleanEnded stillOn={stillOn} />} warm={<WarmEnded stillOn={stillOn} />} />;
}
