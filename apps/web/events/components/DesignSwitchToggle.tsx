"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { DesignOption } from "@bloom/design-kit";
import { DesignToggle } from "@bloom/designs/design-toggle";
import { setDesign } from "@/lib/design-actions";
import type { EventsDesign } from "@/events/lib/design";

// What's on is a static copy per design, picked by the proxy from the cookie.
// So after the cookie changes, the page is asked for again (through the proxy).
// The new design's page is a new tree, which would start at the top: the
// scroll position is noted before the switch and put back once it has drawn.
let scrollBeforeSwitch: number | undefined;

export function DesignSwitchToggle({
  options,
  active,
  className,
}: {
  options: DesignOption[];
  active: EventsDesign;
  className?: string;
}) {
  const router = useRouter();
  useEffect(() => {
    const y = scrollBeforeSwitch;
    if (y === undefined) return;
    scrollBeforeSwitch = undefined;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [active]);
  return (
    <DesignToggle
      switcher={{
        options,
        activeId: active,
        action: async (form) => {
          scrollBeforeSwitch = window.scrollY;
          await setDesign(form);
          router.refresh();
        },
      }}
      side={active === "warm" ? "start" : "end"}
      className={className}
    />
  );
}
