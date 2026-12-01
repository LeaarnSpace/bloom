import { designOptions } from "@bloom/designs/server";
import { DesignToggle } from "@bloom/designs/design-toggle";
import { setDesign } from "@/events/actions";
import type { EventsDesign } from "@/events/lib/design";

// The main site's design toggle, in each design's header. The knob sits where
// that design keeps it on the main site (warm left, clean right).
export function DesignSwitch({ active, className }: { active: EventsDesign; className?: string }) {
  return (
    <DesignToggle
      switcher={{ options: designOptions(), activeId: active, action: setDesign }}
      side={active === "warm" ? "start" : "end"}
      className={className}
    />
  );
}
