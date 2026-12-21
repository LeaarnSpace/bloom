import { getActiveDesignId, type DesignId } from "@bloom/designs/choice";
import d from "./designs.module.css";

// The provider app shows the visitor's Bloom design (clean or warm), chosen
// with the same toggle and cookie as the main site.
export { getActiveDesignId as getDesign, type DesignId };

/** The class on <html> that sets a design's tokens (clean's are the defaults). */
export const designClass: Record<DesignId, string | undefined> = { clean: undefined, warm: d.warm };
