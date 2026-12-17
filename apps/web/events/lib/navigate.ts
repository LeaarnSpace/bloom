import { BASE_PATH } from "./paths";
import { periodOfPath } from "./periods";

/** Is this on the What's on listing itself (or its /events/today pages), not an event page? */
export const isListing = (path: string) => path === BASE_PATH || path === `${BASE_PATH}/` || !!periodOfPath(path);
