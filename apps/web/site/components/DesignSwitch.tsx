import { designOptions } from "@bloom/designs/server";
import type { Design } from "@/site/lib/design";
import { DesignSwitchToggle } from "./DesignSwitchToggle";

// The main site's design toggle, in each design's header. The knob sits where
// that design keeps it on the main site (warm left, clean right).
export function DesignSwitch({ active, className }: { active: Design; className?: string }) {
  return <DesignSwitchToggle options={designOptions()} active={active} className={className} />;
}
