import { designOptions } from "@bloom/designs/choice";
import { DesignToggle, toggleSide } from "@bloom/designs/design-toggle";
import { setDesign } from "@/app/actions/design";
import { getDesign } from "./design";

// The main site's design toggle (Figma "Component 28" in the provider nav).
// The page keeps its tree when the design changes (only the class on <html>
// and the knob change), so the scroll position and open menus stay put.
export async function DesignSwitch() {
  const active = await getDesign();
  return (
    <DesignToggle
      switcher={{ options: designOptions(), activeId: active, action: setDesign }}
      side={toggleSide(active)}
    />
  );
}
