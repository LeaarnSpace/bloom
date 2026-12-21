import type { DesignComponents, DesignEntry } from "@bloom/design-kit";
import { designOptions, type DesignId } from "./catalogue";

export { defaultDesignId, isKnownDesign, seasons } from "./catalogue";

// To add a design: create a folder exporting DesignComponents, then add it to
// catalogue.ts and here.
const loaders: Record<DesignId, () => Promise<DesignComponents>> = {
  warm: () => import("./warm").then((m) => m.default),
  clean: () => import("./clean").then((m) => m.default),
};

export const designs: DesignEntry[] = designOptions.map(({ id, label }) => ({ id, label, load: loaders[id] }));
